import express from "express";
import { createCorsMiddleware } from "./cors.js";
import { AppError } from "./errors.js";
import { verifyGoogleIdToken } from "./google.js";
import { parseClientInput, readIdToken } from "./input.js";
import { signSession, verifySession } from "./tokens.js";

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

function publicUser(user) {
  return { id: user.id, email: user.email, name: user.name };
}

export function handleError(err, _req, res, next) {
  if (res.headersSent) return next(err);
  if (err instanceof AppError) {
    res.status(err.status).json({ error: err.code });
    return;
  }
  if (err.type === "entity.parse.failed") {
    res.status(400).json({ error: "invalid_json" });
    return;
  }
  res.status(500).json({ error: "internal" });
}

export function createApp({ config, store, fetchImpl = fetch }) {
  const app = express();
  app.disable("x-powered-by");
  app.use(createCorsMiddleware(config.corsOrigins));
  app.use(express.json({ limit: "100kb" }));

  app.get("/health", (_req, res) => {
    res.json({ ok: true, service: config.serviceName });
  });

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
      const user = await store.findUserByEmail(claims.email);
      if (!user) throw new AppError(403, "not_onboarded");
      await store.touchGoogleSub(user.id, claims.sub);
      const token = signSession({ sub: user.id, email: user.email }, config.authSecret);
      res.json({ token, user: publicUser(user) });
    }),
  );

  app.get(
    "/v1/me",
    asyncRoute(async (req, res) => {
      const auth = requireUser(req, config);
      if (!store.available) throw new AppError(503, "database_unavailable");
      const user = await store.findUserById(auth.sub);
      if (!user) throw new AppError(401, "unauthorized");
      res.json({ user: publicUser(user) });
    }),
  );

  app.get(
    "/v1/clients",
    asyncRoute(async (req, res) => {
      const auth = requireUser(req, config);
      if (!store.available) throw new AppError(503, "database_unavailable");
      const clients = await store.listClients(auth.sub);
      res.json({ clients });
    }),
  );

  app.post(
    "/v1/clients",
    asyncRoute(async (req, res) => {
      const auth = requireUser(req, config);
      if (!store.available) throw new AppError(503, "database_unavailable");
      const parsed = parseClientInput(req.body);
      if (parsed.error) throw new AppError(400, parsed.error);
      const client = await store.createClient(auth.sub, parsed.value);
      res.status(201).json({ client });
    }),
  );

  app.use(handleError);

  return app;
}
