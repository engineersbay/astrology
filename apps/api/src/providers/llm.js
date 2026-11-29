export function createMockLlmProvider() {
  return {
    name: "mock",
    async chatWithTools({ messages, astrology, language }) {
      const last = [...(messages || [])].reverse().find((m) => m.role === "user");
      const text = String(last?.content || "").toLowerCase();
      let toolResult = null;
      if (astrology && /panchang|tithi/.test(text)) {
        toolResult = await astrology.getPanchang({
          date: new Date().toISOString().slice(0, 10),
          lat: 19.076,
          lng: 72.8777,
          tz: "+05:30",
        });
      } else if (astrology && /match|guna|compat/.test(text)) {
        const sample = {
          name: "Sample",
          dob: "1990-01-15",
          tob: "10:30:00",
          lat: 19.076,
          lng: 72.8777,
          tz: "+05:30",
        };
        toolResult = await astrology.getMatch(sample, { ...sample, name: "Partner", dob: "1992-05-20" });
      } else if (astrology && /dosha|mangal/.test(text)) {
        toolResult = await astrology.getDosha({
          name: "Sample",
          dob: "1990-01-15",
          tob: "10:30:00",
          lat: 19.076,
          lng: 72.8777,
          tz: "+05:30",
        });
      } else if (astrology && /kundli|chart|horoscope/.test(text)) {
        toolResult = await astrology.getKundli({
          name: "Sample",
          dob: "1990-01-15",
          tob: "10:30:00",
          lat: 19.076,
          lng: 72.8777,
          tz: "+05:30",
        });
      }
      const reply =
        language === "hi"
          ? "यह मॉक एजेंट उत्तर है। लाइव Azure कनेक्ट होने पर वास्तविक व्याख्या मिलेगी।"
          : "Mock agent reply. Connect Azure OpenAI for live interpretations.";
      return {
        provider: "mock",
        reply: toolResult ? `${reply}\n\nTool data: ${JSON.stringify(toolResult).slice(0, 1200)}` : reply,
        toolResult,
      };
    },
  };
}

export function createAzureOpenAiProvider({
  endpoint,
  apiKey,
  deployment,
  apiVersion = "2024-10-21",
  fetchImpl = fetch,
}) {
  const base = String(endpoint || "").replace(/\/$/, "");

  return {
    name: "azure",
    async chatWithTools({ messages, astrology, language, user }) {
      const system = [
        "You are Astro Office assistant for Vedic astrology.",
        "Prefer concise answers. Use tool results when provided in context.",
        `User language preference: ${language || "en"}.`,
        user?.name ? `Speaking with ${user.name}.` : "",
      ]
        .filter(Boolean)
        .join(" ");

      let toolContext = "";
      const last = [...(messages || [])].reverse().find((m) => m.role === "user");
      const text = String(last?.content || "").toLowerCase();
      if (astrology) {
        if (/panchang|tithi/.test(text)) {
          toolContext = JSON.stringify(
            await astrology.getPanchang({
              date: new Date().toISOString().slice(0, 10),
              lat: 19.076,
              lng: 72.8777,
              tz: "+05:30",
            }),
          );
        } else if (/kundli|chart|horoscope|dosha|mangal/.test(text)) {
          const birth = {
            name: "Client",
            dob: "1990-01-15",
            tob: "10:30:00",
            lat: 19.076,
            lng: 72.8777,
            tz: "+05:30",
          };
          toolContext = JSON.stringify(
            /dosha|mangal/.test(text) ? await astrology.getDosha(birth) : await astrology.getKundli(birth),
          );
        }
      }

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
            ...(toolContext ? [{ role: "system", content: `Astrology tool data:\n${toolContext}` }] : []),
            ...(messages || []).map((m) => ({ role: m.role, content: String(m.content || "") })),
          ],
          temperature: 0.4,
          max_tokens: 800,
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
      return { provider: "azure", reply, raw: json };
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
