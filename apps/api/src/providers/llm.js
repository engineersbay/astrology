function birthFromClientContext(clientContext) {
  if (!clientContext?.dob || !clientContext?.tob) return null;
  return {
    name: clientContext.name || "Client",
    dob: clientContext.dob,
    tob: clientContext.tob,
    lat: Number(clientContext.lat ?? 19.076),
    lng: Number(clientContext.lng ?? 72.8777),
    tz: clientContext.tz || "+05:30",
    ayanamsa: clientContext.ayanamsa || "lahiri",
    place: clientContext.place || "",
  };
}

function normalizeChatMessages(messages = []) {
  return (messages || [])
    .map((m) => {
      const roleRaw = String(m?.role || "");
      const role = roleRaw === "bot" || roleRaw === "assistant" ? "assistant" : roleRaw === "system" ? "system" : "user";
      const content = String(m?.content || "").trim();
      if (!content || (role !== "user" && role !== "assistant" && role !== "system")) return null;
      return { role, content };
    })
    .filter(Boolean)
    .slice(-40);
}

function clientProfileBlock(clientContext) {
  if (!clientContext) return "";
  return [
    "Attached client profile (already known — never ask for birth details again):",
    `Name: ${clientContext.name || "—"}`,
    `DOB: ${clientContext.dob || "—"}`,
    `TOB: ${clientContext.tob || "—"}`,
    `Place: ${clientContext.place || "—"}`,
    `Coordinates: ${clientContext.lat ?? "—"}, ${clientContext.lng ?? "—"}`,
    `Timezone: ${clientContext.tz || "+05:30"}`,
    `Ayanamsa: ${clientContext.ayanamsa || "lahiri"}`,
    `Gender: ${clientContext.gender || "—"}`,
  ].join("\n");
}

async function gatherToolContext({ astrology, text, birth }) {
  if (!astrology) return "";
  const wantsPanchang = /panchang|tithi|muhurt|today|festival/.test(text);
  const wantsMatch = /match|guna|compat|marriage matching/.test(text);
  const wantsDosha = /dosha|mangal/.test(text);
  const wantsDasha = /dasha|future|timing|career|period|antardasha|mahadasha|prediction|when|next/.test(text);
  const wantsKundli = /kundli|chart|horoscope|lagna|rasi|planet|house|cusp|kp|rectif/.test(text);

  const sample = birth || {
    name: "Sample",
    dob: "1990-01-15",
    tob: "10:30:00",
    lat: 19.076,
    lng: 72.8777,
    tz: "+05:30",
  };

  try {
    if (wantsPanchang) {
      return JSON.stringify(
        await astrology.getPanchang({
          date: new Date().toISOString().slice(0, 10),
          lat: sample.lat,
          lng: sample.lng,
          tz: sample.tz,
        }),
      );
    }
    if (wantsMatch) {
      return JSON.stringify(
        await astrology.getMatch(sample, { ...sample, name: "Partner", dob: "1992-05-20" }),
      );
    }
    if (wantsDosha && astrology.getDosha) {
      return JSON.stringify(await astrology.getDosha(sample));
    }
    if (wantsDasha && astrology.getDasha) {
      return JSON.stringify(await astrology.getDasha(sample));
    }
    if ((wantsKundli || wantsDasha || birth) && astrology.getKundli) {
      return JSON.stringify(await astrology.getKundli(sample));
    }
  } catch (err) {
    return JSON.stringify({ tool_error: err?.code || err?.message || "tool_failed" });
  }
  return "";
}

export function createMockLlmProvider() {
  return {
    name: "mock",
    async chatWithTools({ messages, astrology, language, clientContext }) {
      const normalized = normalizeChatMessages(messages);
      const last = [...normalized].reverse().find((m) => m.role === "user");
      const text = String(last?.content || "").toLowerCase();
      const birth = birthFromClientContext(clientContext);
      const toolResultRaw = await gatherToolContext({ astrology, text, birth });
      const toolResult = toolResultRaw ? JSON.parse(toolResultRaw) : null;
      const who = birth?.name || "the client";
      const reply =
        language === "hi"
          ? birth
            ? `${who} की कुंडली संदर्भ में यह मॉक उत्तर है। भविष्य के लिए वर्तमान दशा पर ध्यान दें।`
            : "यह मॉक एजेंट उत्तर है। क्लाइंट चुनें या Azure कनेक्ट करें।"
          : birth
            ? `Using attached chart for ${who} (${birth.dob} ${birth.tob}, ${birth.place || "place n/a"}). Mock future guidance: focus on current dasha themes; ask about career, marriage, or health for a sharper answer.`
            : "Mock agent reply. Select a client to attach birth details, or connect Azure OpenAI for live interpretations.";
      return {
        provider: "mock",
        reply: toolResult ? `${reply}\n\nTool data: ${JSON.stringify(toolResult).slice(0, 1200)}` : reply,
        toolResult,
        clientAttached: Boolean(birth),
      };
    },
  };
}

function todayIsoDate(now = new Date()) {
  return now.toISOString().slice(0, 10);
}

function annotateDashaForToday(toolJson, today = todayIsoDate()) {
  if (!toolJson) return toolJson;
  try {
    const data = typeof toolJson === "string" ? JSON.parse(toolJson) : toolJson;
    const payload = data?.data?.data || data?.data || data;
    const periods = Array.isArray(payload?.dasha_periods) ? payload.dasha_periods : [];
    const nowMs = Date.parse(`${today}T12:00:00Z`);
    const inRange = (start, end) => {
      const a = Date.parse(start);
      const b = Date.parse(end);
      return Number.isFinite(a) && Number.isFinite(b) && nowMs >= a && nowMs <= b;
    };
    const currentMaha = periods.find((p) => inRange(p.start, p.end)) || null;
    const currentAntar =
      (currentMaha?.antardasha || []).find((p) => inRange(p.start, p.end)) || null;
    const upcomingMaha = periods.filter((p) => Date.parse(p.start) > nowMs).slice(0, 4);
    const annotated = {
      ...data,
      _sessionClock: {
        today,
        instruction:
          "Use only current and future windows relative to today. Do not present past years as upcoming advice.",
        currentMahadasha: currentMaha
          ? { name: currentMaha.name, start: currentMaha.start, end: currentMaha.end }
          : null,
        currentAntardasha: currentAntar
          ? { name: currentAntar.name, start: currentAntar.start, end: currentAntar.end }
          : null,
        upcomingMahadasha: upcomingMaha.map((p) => ({
          name: p.name,
          start: p.start,
          end: p.end,
        })),
      },
    };
    return JSON.stringify(annotated);
  } catch {
    return typeof toolJson === "string" ? toolJson : JSON.stringify(toolJson);
  }
}

export function createAzureOpenAiProvider({
  endpoint,
  apiKey,
  deployment,
  apiVersion = "2024-10-21",
  fetchImpl = fetch,
  now = () => new Date(),
}) {
  const base = String(endpoint || "").replace(/\/$/, "");

  return {
    name: "azure",
    async chatWithTools({ messages, astrology, language, user, clientContext }) {
      const birth = birthFromClientContext(clientContext);
      const profile = clientProfileBlock(clientContext);
      const today = todayIsoDate(now());
      const year = today.slice(0, 4);
      const system = [
        "You are Astro Office assistant for Vedic / KP astrology.",
        `CRITICAL CLOCK: Today is ${today} (year ${year}). The live product date is NOT 2024.`,
        `When giving timing, career, marriage, or dasha advice, anchor on ${today} and later.`,
        "Never describe 2023–2025 (or any date before today) as upcoming / next / future windows.",
        "If tool data includes past periods, label them briefly as past context only, then focus on current + next periods.",
        "Keep a continuous counseling session: use prior turns; do not restart from scratch.",
        "Prefer concise, practical answers with near-term and future timing when asked.",
        "If a client profile is attached, NEVER ask for date/time/place of birth again — use that profile.",
        "If the user says something is in the past and wants the future, shift to upcoming dasha/transit windows from today.",
        "Format every reply for a chat UI using short Markdown:",
        "- Start with a one-line **summary** that mentions the current period relative to today",
        "- Use bullet lists for timing windows, strengths, cautions (dates must be >= today when labeled future)",
        "- Use ## section headings only when needed (Career, Marriage, Next steps)",
        "- End with 1 short follow-up question",
        "- Avoid walls of prose; keep under ~180 words unless user asks for detail",
        `User language preference: ${language || "en"}.`,
        user?.name ? `Speaking with ${user.name}.` : "",
        profile,
      ]
        .filter(Boolean)
        .join("\n");

      const normalized = normalizeChatMessages(messages);
      const last = [...normalized].reverse().find((m) => m.role === "user");
      const text = String(last?.content || "").toLowerCase();
      // If a client is attached, always try to load chart/dasha context for grounded answers.
      let toolContext = await gatherToolContext({
        astrology,
        text: birth ? `${text} kundli dasha future` : text,
        birth,
      });
      if (toolContext) toolContext = annotateDashaForToday(toolContext, today);

      const url = `${base}/openai/deployments/${deployment}/chat/completions?api-version=${apiVersion}`;
      const res = await fetchImpl(url, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "api-key": apiKey,
        },
        body: JSON.stringify({
          messages: [
            { role: "system", content: system },
            ...(toolContext
              ? [
                  {
                    role: "system",
                    content: `Astrology tool data (today=${today}). Prefer _sessionClock current/upcoming fields:\n${toolContext.slice(0, 12000)}`,
                  },
                ]
              : []),
            ...normalized,
          ],
          temperature: 0.4,
          max_tokens: 1000,
        }),
      });
      if (!res.ok) {
        let detail = "";
        try {
          detail = await res.text();
        } catch {
          detail = "";
        }
        const err = new Error("azure_openai_failed");
        err.code = "azure_openai_failed";
        err.status = res.status;
        err.detail = detail.slice(0, 500);
        console.error("azure_openai_failed", res.status, err.detail);
        throw err;
      }
      const json = await res.json();
      const reply = json.choices?.[0]?.message?.content || "";
      return { provider: "azure", reply, raw: json, clientAttached: Boolean(birth) };
    },
  };
}

export function createLlmProvider(config, fetchImpl = fetch) {
  const mode = String(config.llmProvider || "mock").toLowerCase();
  if (
    mode === "azure" &&
    config.azureOpenAiEndpoint &&
    config.azureOpenAiApiKey &&
    config.azureOpenAiDeployment
  ) {
    return createAzureOpenAiProvider({
      endpoint: config.azureOpenAiEndpoint,
      apiKey: config.azureOpenAiApiKey,
      deployment: config.azureOpenAiDeployment,
      apiVersion: config.azureOpenAiApiVersion,
      fetchImpl,
    });
  }
  return createMockLlmProvider();
}
