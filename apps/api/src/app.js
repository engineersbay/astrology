import express from "express";
import { createCorsMiddleware } from "./cors.js";
import { AppError } from "./errors.js";
import { verifyGoogleIdToken } from "./google.js";
import { parseClientInput, readIdToken } from "./input.js";
import { signSession, verifySession } from "./tokens.js";
import { enrichUsageSummary, monthBounds } from "./pricing.js";
import {
  USER_STATUS,
  authDenialCode,
  displayNameFromEmail,
  isAdmin,
  isApproved,
  isSuperAdmin,
} from "./user-access.js";
import {
  publicSettingsView,
  sanitizeSettingsInput,
} from "./settings.js";

function asyncRoute(fn) {
  return (req, res, next) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
}

function requireUser(req, config) {
  const header = req.get("authorization") || "";
  const match = /^Bearer\s+(\S+)$/i.exec(header);
  if (!match) throw new AppError(401, "unauthorized");
  const claims = verifySession(match[1], config.authSecret);
  if (!claims) throw new AppError(401, "unauthorized");
  return claims;
}

async function requireApprovedUser(req, config, store) {
  const auth = requireUser(req, config);
  if (!store.available) throw new AppError(503, "database_unavailable");
  const user = await store.findUserById(auth.sub);
  if (!user || !isApproved(user)) throw new AppError(401, "unauthorized");
  return user;
}

async function requireAdmin(req, config, store) {
  const user = await requireApprovedUser(req, config, store);
  if (!isAdmin(user)) throw new AppError(403, "admin_required");
  return user;
}

async function requireSuperAdmin(req, config, store) {
  const user = await requireApprovedUser(req, config, store);
  if (!isSuperAdmin(user)) throw new AppError(403, "superadmin_required");
  return user;
}

function publicUser(user) {
  return {
    id: user.id,
    email: user.email,
    name: user.name,
    status: user.status,
    role: user.role,
  };
}

export function handleError(err, _req, res, next) {
  if (res.headersSent) return next(err);
  if (err instanceof AppError) {
    res.status(err.status).json({ error: err.code });
    return;
  }
  if (
    err?.code === "prokerala_auth_failed" ||
    err?.code === "prokerala_request_failed" ||
    err?.code === "astrologyapi_request_failed"
  ) {
    res.status(502).json({ error: err.code });
    return;
  }
  if (err?.code === "capability_unsupported") {
    res.status(501).json({ error: err.code, capability: err.capability });
    return;
  }
  if (err?.code === "azure_openai_failed") {
    res.status(502).json({ error: err.code });
    return;
  }
  if (err?.code === "birth_required" || err?.code === "coordinates_required") {
    res.status(400).json({ error: err.code });
    return;
  }
  if (err.type === "entity.parse.failed") {
    res.status(400).json({ error: "invalid_json" });
    return;
  }
  res.status(500).json({ error: "internal" });
}

export function createApp({
  config,
  store,
  fetchImpl = fetch,
  astrology,
  llm,
  runtime = null,
  refreshProviders = null,
}) {
  const app = express();
  app.disable("x-powered-by");
  app.use(createCorsMiddleware(config.corsOrigins));
  app.use(express.json({ limit: "200kb" }));

  const getAstrology = () => runtime?.astrology ?? astrology;
  const getLlm = () => runtime?.llm ?? llm;

  app.get("/health", (_req, res) => {
    const a = getAstrology();
    const l = getLlm();
    res.json({
      ok: true,
      service: config.serviceName,
      astrology: a?.name || "none",
      astrologyVendors: a?.adapters || [],
      llm: l?.name || "none",
    });
  });

  app.get(
    "/v1/astrology/capabilities",
    asyncRoute(async (req, res) => {
      await requireApprovedUser(req, config, store);
      const provider = getAstrology();
      const capabilities = provider?.getCapabilities?.() || provider?.capabilities || {};
      res.json({
        vendors: provider?.adapters || [provider?.name].filter(Boolean),
        capabilities,
      });
    }),
  );

  app.post(
    "/v1/auth/google",
    asyncRoute(async (req, res) => {
      if (!config.googleClientId) throw new AppError(503, "google_not_configured");
      if (!store.available) throw new AppError(503, "database_unavailable");
      if (!config.authSecret) throw new AppError(503, "auth_secret_missing");
      const parsed = readIdToken(req.body);
      if (parsed.error) throw new AppError(400, parsed.error);
      const claims = await verifyGoogleIdToken(
        parsed.value,
        config.googleClientId,
        fetchImpl,
        config.googleTokeninfoUrl,
      );

      let user = await store.findUserByEmail(claims.email);
      if (!user) {
        user = await store.registerPendingUser({
          email: claims.email,
          name: displayNameFromEmail(claims.email),
        });
      }

      const denial = authDenialCode(user);
      if (denial) throw new AppError(403, denial);

      await store.touchGoogleSub(user.id, claims.sub);
      const token = signSession({ sub: user.id, email: user.email }, config.authSecret);
      res.json({ token, user: publicUser(user) });
    }),
  );

  app.get(
    "/v1/me",
    asyncRoute(async (req, res) => {
      const user = await requireApprovedUser(req, config, store);
      res.json({ user: publicUser(user) });
    }),
  );

  app.get(
    "/v1/clients",
    asyncRoute(async (req, res) => {
      const user = await requireApprovedUser(req, config, store);
      const clients = await store.listClients(user.id);
      res.json({ clients });
    }),
  );

  app.post(
    "/v1/clients",
    asyncRoute(async (req, res) => {
      const user = await requireApprovedUser(req, config, store);
      const parsed = parseClientInput(req.body);
      if (parsed.error) throw new AppError(400, parsed.error);
      const client = await store.createClient(user.id, parsed.value);
      await recordUsageSafe(store, {
        userId: user.id,
        eventType: "client_create",
      });
      res.status(201).json({ client });
    }),
  );

  app.get(
    "/v1/admin/users",
    asyncRoute(async (req, res) => {
      await requireAdmin(req, config, store);
      const users = await store.listUsers();
      res.json({ users: users.map(publicUser) });
    }),
  );

  app.get(
    "/v1/admin/usage",
    asyncRoute(async (req, res) => {
      await requireAdmin(req, config, store);
      const month = monthBounds();
      const from =
        typeof req.query.from === "string" && req.query.from ? req.query.from : month.from;
      const to = typeof req.query.to === "string" && req.query.to ? req.query.to : month.to;
      const label =
        from === month.from && to === month.to
          ? month.label
          : `${String(from).slice(0, 10)}…${String(to).slice(0, 10)}`;
      const items = await store.summarizeUsage({ from, to });
      res.json(enrichUsageSummary(items, { from, to, label }));
    }),
  );

  app.post(
    "/v1/admin/users/:id/approve",
    asyncRoute(async (req, res) => {
      await requireAdmin(req, config, store);
      const updated = await store.setUserStatus(req.params.id, USER_STATUS.approved);
      if (!updated) throw new AppError(404, "user_not_found");
      res.json({ user: publicUser(updated) });
    }),
  );

  app.post(
    "/v1/admin/users/:id/reject",
    asyncRoute(async (req, res) => {
      await requireAdmin(req, config, store);
      const updated = await store.setUserStatus(req.params.id, USER_STATUS.rejected);
      if (!updated) throw new AppError(404, "user_not_found");
      res.json({ user: publicUser(updated) });
    }),
  );

  app.get(
    "/v1/admin/settings",
    asyncRoute(async (req, res) => {
      await requireSuperAdmin(req, config, store);
      if (!store.available) throw new AppError(503, "database_unavailable");
      const settingsMap = await store.getAppSettings();
      res.json(publicSettingsView(config, settingsMap));
    }),
  );

  app.put(
    "/v1/admin/settings",
    asyncRoute(async (req, res) => {
      const admin = await requireSuperAdmin(req, config, store);
      if (!store.available) throw new AppError(503, "database_unavailable");
      const updates = sanitizeSettingsInput(req.body || {});
      const settingsMap = await store.setAppSettings(updates, admin.id);
      if (typeof refreshProviders === "function") await refreshProviders();
      res.json(publicSettingsView(config, settingsMap));
    }),
  );

  app.post(
    "/v1/admin/maintenance/clear-cache",
    asyncRoute(async (req, res) => {
      await requireSuperAdmin(req, config, store);
      if (!store.available) throw new AppError(503, "database_unavailable");
      const cleared = typeof store.clearCalcCache === "function" ? await store.clearCalcCache() : 0;
      res.json({ ok: true, cleared });
    }),
  );

  app.post(
    "/v1/admin/settings/test-astrology",
    asyncRoute(async (req, res) => {
      await requireSuperAdmin(req, config, store);
      const provider = getAstrology();
      if (!provider?.getPanchang) throw new AppError(503, "astrology_unavailable");
      const result = await provider.getPanchang({
        date: new Date().toISOString().slice(0, 10),
        lat: 19.076,
        lng: 72.8777,
        tz: "+05:30",
      });
      res.json({ ok: true, provider: provider.name, sample: result });
    }),
  );

  app.post(
    "/v1/admin/settings/test-llm",
    asyncRoute(async (req, res) => {
      await requireSuperAdmin(req, config, store);
      const provider = getLlm();
      if (!provider?.chatWithTools) throw new AppError(503, "llm_unavailable");
      const result = await provider.chatWithTools({
        user: { id: 0, email: "settings-test@local", name: "Settings", role: "superadmin" },
        messages: [{ role: "user", content: "Reply with the single word OK." }],
        language: "en",
        astrology: getAstrology(),
        store,
      });
      res.json({ ok: true, provider: provider.name, reply: result });
    }),
  );

  app.post(
    "/v1/charts/kundli",
    asyncRoute(async (req, res) => {
      const user = await requireApprovedUser(req, config, store);
      const provider = getAstrology();
      if (!provider) throw new AppError(503, "astrology_unavailable");
      const birth = await resolveBirth(req.body, user, store);
      const result = await provider.getKundli(birth);
      await recordUsageSafe(store, {
        userId: user.id,
        eventType: "chart_kundli",
      });
      res.json(result);
    }),
  );

  app.post(
    "/v1/charts/dosha",
    asyncRoute(async (req, res) => {
      const user = await requireApprovedUser(req, config, store);
      const provider = getAstrology();
      if (!provider) throw new AppError(503, "astrology_unavailable");
      const birth = await resolveBirth(req.body, user, store);
      const result = await provider.getDosha(birth);
      await recordUsageSafe(store, {
        userId: user.id,
        eventType: "chart_dosha",
      });
      res.json(result);
    }),
  );

  app.post(
    "/v1/match",
    asyncRoute(async (req, res) => {
      const user = await requireApprovedUser(req, config, store);
      const provider = getAstrology();
      if (!provider) throw new AppError(503, "astrology_unavailable");
      const a = await resolveBirth(
        { clientId: req.body?.boyClientId, ...(req.body?.boy || {}) },
        user,
        store,
      );
      const b = await resolveBirth(
        { clientId: req.body?.girlClientId, ...(req.body?.girl || {}) },
        user,
        store,
      );
      const result = await provider.getMatch(a, b);
      await recordUsageSafe(store, {
        userId: user.id,
        eventType: "match",
      });
      res.json(result);
    }),
  );

  app.get(
    "/v1/panchang",
    asyncRoute(async (req, res) => {
      const user = await requireApprovedUser(req, config, store);
      const provider = getAstrology();
      if (!provider) throw new AppError(503, "astrology_unavailable");
      const result = await provider.getPanchang({
        date: req.query.date,
        lat: Number(req.query.lat),
        lng: Number(req.query.lng),
        tz: req.query.tz || "+05:30",
      });
      await recordUsageSafe(store, {
        userId: user.id,
        eventType: "panchang",
      });
      res.json(result);
    }),
  );

  function calcRoute(path, eventType, runner) {
    app.post(
      path,
      asyncRoute(async (req, res) => {
        const user = await requireApprovedUser(req, config, store);
        const provider = getAstrology();
        if (!provider) throw new AppError(503, "astrology_unavailable");
        const result = await runner(provider, req, user);
        await recordUsageSafe(store, { userId: user.id, eventType });
        res.json(result);
      }),
    );
  }

  calcRoute("/v1/calc/kundli", "chart_kundli", async (provider, req, user) =>
    provider.getKundli(await resolveBirth(req.body, user, store)),
  );
  calcRoute("/v1/calc/dosha", "chart_dosha", async (provider, req, user) =>
    provider.getDosha(await resolveBirth(req.body, user, store)),
  );
  calcRoute("/v1/calc/match", "match", async (provider, req, user) => {
    const boyId = req.body?.boyClientId ?? req.body?.clientId;
    const girlId = req.body?.girlClientId ?? req.body?.partnerClientId ?? req.body?.clientId;
    const a = await resolveBirth({ clientId: boyId, ...(req.body?.boy || {}) }, user, store);
    const b = await resolveBirth({ clientId: girlId, ...(req.body?.girl || {}) }, user, store);
    return provider.getMatch(a, b);
  });
  calcRoute("/v1/calc/panchang", "panchang", async (provider, req) =>
    provider.getPanchang({
      date: req.body?.date,
      lat: Number(req.body?.lat ?? 19.076),
      lng: Number(req.body?.lng ?? 72.8777),
      tz: req.body?.tz || "+05:30",
    }),
  );
  calcRoute("/v1/calc/dasha", "chart_dasha", async (provider, req, user) =>
    provider.getDasha(await resolveBirth(req.body, user, store)),
  );
  calcRoute("/v1/calc/ashtakvarga", "chart_ashtakvarga", async (provider, req, user) =>
    provider.getAshtakvarga(await resolveBirth(req.body, user, store)),
  );
  calcRoute("/v1/calc/shodash", "chart_shodash", async (provider, req, user) =>
    provider.getShodash(await resolveBirth(req.body, user, store)),
  );
  calcRoute("/v1/calc/bhava", "chart_bhava", async (provider, req, user) =>
    provider.getBhava(await resolveBirth(req.body, user, store)),
  );
  calcRoute("/v1/calc/muhurt", "muhurt", async (provider, req) =>
    provider.getMuhurt({
      date: req.body?.date,
      lat: Number(req.body?.lat ?? 19.076),
      lng: Number(req.body?.lng ?? 72.8777),
      tz: req.body?.tz || "+05:30",
      event: req.body?.event,
    }),
  );
  calcRoute("/v1/calc/transit", "transit", async (provider, req) =>
    provider.getTransit({
      date: req.body?.date,
      lat: Number(req.body?.lat ?? 19.076),
      lng: Number(req.body?.lng ?? 72.8777),
      tz: req.body?.tz || "+05:30",
    }),
  );
  calcRoute("/v1/calc/gemstones", "gemstones", async (provider, req, user) =>
    provider.getGemSuggestion(await resolveBirth(req.body, user, store)),
  );
  calcRoute("/v1/calc/numerology", "numerology", async (provider, req, user) => {
    const birth = req.body?.clientId ? await resolveBirth(req.body, user, store) : null;
    return provider.getNumerology({
      name: req.body?.name || birth?.name,
      dob: req.body?.dob || birth?.dob,
    });
  });
  calcRoute("/v1/calc/lalkitab", "lalkitab", async (provider, req, user) =>
    provider.getLalKitab(await resolveBirth(req.body, user, store)),
  );
  calcRoute("/v1/calc/kp/prashna", "kp_prashna", async (provider, req, user) => {
    const birth = req.body?.clientId || (req.body?.dob && req.body?.tob)
      ? await resolveBirth(req.body, user, store)
      : null;
    return provider.getKpPrashna({ number: req.body?.number, birth });
  });
  calcRoute("/v1/calc/kp/cusps", "kp_cusps", async (provider, req, user) =>
    provider.getKpCusps(await resolveBirth(req.body, user, store)),
  );
  calcRoute("/v1/calc/kp/predictions", "kp_predictions", async (provider, req, user) =>
    provider.getKpPredictions(await resolveBirth(req.body, user, store)),
  );
  calcRoute("/v1/calc/biorhythm", "biorhythm", async (provider, req, user) => {
    const birth = req.body?.clientId ? await resolveBirth(req.body, user, store) : null;
    return provider.getBiorhythm({
      dob: req.body?.dob || birth?.dob,
      date: req.body?.date,
    });
  });
  calcRoute("/v1/calc/babynames", "babynames", async (provider, req) =>
    provider.getBabyNames({ nakshatra: req.body?.nakshatra, pada: req.body?.pada }),
  );
  calcRoute("/v1/calc/ruling", "ruling", async (provider, req) =>
    provider.getRuling({
      date: req.body?.date,
      tz: req.body?.tz || "+05:30",
    }),
  );
  calcRoute("/v1/calc/tara", "tara", async (provider, req, user) =>
    provider.getTara(await resolveBirth(req.body, user, store)),
  );

  app.get(
    "/v1/agent/history",
    asyncRoute(async (req, res) => {
      const user = await requireApprovedUser(req, config, store);
      const clientId = Number(req.query.clientId) || 0;
      if (!store.available || typeof store.getAgentChat !== "function") {
        res.json({ clientId, messages: [], updatedAt: null });
        return;
      }
      const chat = await store.getAgentChat(user.id, clientId);
      res.json({ clientId, ...chat });
    }),
  );

  app.put(
    "/v1/agent/history",
    asyncRoute(async (req, res) => {
      const user = await requireApprovedUser(req, config, store);
      if (!store.available || typeof store.saveAgentChat !== "function") {
        throw new AppError(503, "database_unavailable");
      }
      const clientId = Number(req.body?.clientId) || 0;
      const messages = Array.isArray(req.body?.messages) ? req.body.messages : [];
      const normalized = messages
        .map((m) => ({
          role: m?.role === "assistant" || m?.role === "bot" ? "bot" : "user",
          content: String(m?.content || "").slice(0, 8000),
          at: m?.at || new Date().toISOString(),
        }))
        .filter((m) => m.content);
      const chat = await store.saveAgentChat(user.id, clientId, normalized);
      res.json({ clientId, ...chat });
    }),
  );

  app.delete(
    "/v1/agent/history",
    asyncRoute(async (req, res) => {
      const user = await requireApprovedUser(req, config, store);
      if (!store.available || typeof store.clearAgentChat !== "function") {
        throw new AppError(503, "database_unavailable");
      }
      const clientId = Number(req.query.clientId) || 0;
      const chat = await store.clearAgentChat(user.id, clientId);
      res.json({ clientId, ...chat });
    }),
  );

  app.post(
    "/v1/agent/chat",
    asyncRoute(async (req, res) => {
      const user = await requireApprovedUser(req, config, store);
      const provider = getLlm();
      if (!provider) throw new AppError(503, "llm_unavailable");
      const messages = Array.isArray(req.body?.messages) ? req.body.messages : [];
      const clientId = req.body?.clientId ? Number(req.body.clientId) : null;
      let clientContext = null;
      if (clientId) {
        const clients = await store.listClients(user.id);
        clientContext = clients.find((c) => Number(c.id) === clientId) || null;
      }
      const result = await provider.chatWithTools({
        user,
        messages,
        language: req.body?.language || "en",
        astrology: getAstrology(),
        store,
        clientContext,
      });
      // Persist full thread for this client so history restores on profile select.
      if (store.available && typeof store.saveAgentChat === "function") {
        const thread = [
          ...messages.map((m) => ({
            role: m?.role === "assistant" || m?.role === "bot" ? "bot" : "user",
            content: String(m?.content || ""),
            at: m?.at || undefined,
          })),
          {
            role: "bot",
            content: String(result.reply || ""),
            at: new Date().toISOString(),
          },
        ].filter((m) => m.content);
        try {
          await store.saveAgentChat(user.id, clientId || 0, thread);
        } catch {
          // History persistence must not break the reply.
        }
      }
      await recordUsageSafe(store, {
        userId: user.id,
        eventType: "agent_chat",
        meta: clientId ? { clientId } : null,
      });
      res.json({ ...result, historySaved: true });
    }),
  );

  app.use(handleError);
  return app;
}

async function resolveBirth(body, user, store) {
  if (body?.clientId) {
    const clients = await store.listClients(user.id);
    const client = clients.find((c) => String(c.id) === String(body.clientId));
    if (!client) throw new AppError(404, "client_not_found");
    return birthFromClient(client);
  }
  if (body?.dob && body?.tob) {
    return {
      name: body.name || "Client",
      dob: body.dob,
      tob: body.tob,
      lat: Number(body.lat),
      lng: Number(body.lng),
      tz: body.tz || "+05:30",
      ayanamsa: body.ayanamsa || "lahiri",
      place: body.place || "",
    };
  }
  throw new AppError(400, "birth_required");
}

function birthFromClient(client) {
  if (!client.dob || !client.tob) throw new AppError(400, "birth_required");
  return {
    name: client.name,
    dob: client.dob,
    tob: client.tob,
    lat: Number(client.lat ?? 19.076),
    lng: Number(client.lng ?? 72.8777),
    tz: client.tz || "+05:30",
    ayanamsa: client.ayanamsa || "lahiri",
    place: client.place || "",
  };
}

async function recordUsageSafe(store, event) {
  try {
    if (typeof store.recordUsage === "function") {
      await store.recordUsage(event);
    }
  } catch {
    // Metering must not break the product response.
  }
}
