import { useEffect, useRef, useState, type ReactNode } from "react";
import { api, type ApiError } from "./api";
import { useAuth } from "./auth";

type AgentMsg = { role: "user" | "bot"; content: string; at?: string };

function agentStorageKey(clientId: string) {
  return `astro-office:agent-session:${clientId || "none"}`;
}

function defaultAgentWelcome(clientName?: string): AgentMsg[] {
  return [
    {
      role: "bot",
      at: new Date().toISOString(),
      content: clientName
        ? `**${clientName}** — chart attached.\n\nAsk about:\n- Career timing (next 12 months)\n- Marriage / relationships\n- Health caution periods\n- Current dasha theme\n\nI already have birth details.`
        : "Select a client to attach their kundli, then ask about career, marriage, health, or dasha timing.",
    },
  ];
}

function loadAgentSession(clientId: string): AgentMsg[] {
  try {
    const raw = sessionStorage.getItem(agentStorageKey(clientId));
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveAgentSession(clientId: string, messages: AgentMsg[]) {
  try {
    sessionStorage.setItem(agentStorageKey(clientId), JSON.stringify(messages.slice(-40)));
  } catch {
    // ignore
  }
}

function inlineFormat(text: string): ReactNode[] {
  const parts = text.split(/(\*\*[^*]+\*\*|\*[^*]+\*|`[^`]+`)/g);
  return parts.map((part, i) => {
    if (part.startsWith("**") && part.endsWith("**")) {
      return <strong key={i}>{part.slice(2, -2)}</strong>;
    }
    if (part.startsWith("*") && part.endsWith("*")) {
      return <em key={i}>{part.slice(1, -1)}</em>;
    }
    if (part.startsWith("`") && part.endsWith("`")) {
      return <code key={i}>{part.slice(1, -1)}</code>;
    }
    return <span key={i}>{part}</span>;
  });
}

function RichText({ content }: { content: string }) {
  const blocks = content.replace(/\r\n/g, "\n").trim().split(/\n{2,}/);
  return (
    <div className="agent-rich">
      {blocks.map((block, bi) => {
        const lines = block.split("\n").map((l) => l.trimEnd());
        const isList = lines.every((l) => /^\s*([-•*]|\d+[.)])\s+/.test(l));
        if (isList) {
          const ordered = /^\s*\d+[.)]\s+/.test(lines[0] || "");
          const ListTag = ordered ? "ol" : "ul";
          return (
            <ListTag key={bi} className="agent-rich-list">
              {lines.map((line, li) => (
                <li key={li}>{inlineFormat(line.replace(/^\s*([-•*]|\d+[.)])\s+/, ""))}</li>
              ))}
            </ListTag>
          );
        }
        const heading = /^(#{1,3})\s+(.+)$/.exec(lines[0] || "");
        if (heading && lines.length === 1) {
          return (
            <p key={bi} className={`agent-rich-h agent-rich-h${heading[1].length}`}>
              {inlineFormat(heading[2])}
            </p>
          );
        }
        return (
          <p key={bi} className="agent-rich-p">
            {lines.map((line, li) => (
              <span key={li}>
                {li > 0 ? <br /> : null}
                {inlineFormat(line)}
              </span>
            ))}
          </p>
        );
      })}
    </div>
  );
}

function CopyButton({ text, label = "Copy" }: { text: string; label?: string }) {
  const [state, setState] = useState<"idle" | "ok" | "err">("idle");
  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      setState("ok");
      window.setTimeout(() => setState("idle"), 1400);
    } catch {
      setState("err");
      window.setTimeout(() => setState("idle"), 1400);
    }
  }
  return (
    <button type="button" className="agent-copy-btn" onClick={() => void copy()} title="Copy to clipboard">
      {state === "ok" ? "Copied" : state === "err" ? "Failed" : label}
    </button>
  );
}

const QUICK_PROMPTS = [
  "Next 12 months career timing",
  "Current dasha theme",
  "Marriage window ahead",
  "Health caution periods",
];

export function AgentFab() {
  const { clients } = useAuth();
  const [open, setOpen] = useState(false);
  const [clientId, setClientId] = useState<string>("");
  const [messages, setMessages] = useState<AgentMsg[]>([]);
  const [q, setQ] = useState("");
  const [busy, setBusy] = useState(false);
  const [copiedAll, setCopiedAll] = useState(false);
  const bodyRef = useRef<HTMLDivElement>(null);
  const selected = clients.find((c) => String(c.id) === clientId);

  useEffect(() => {
    if (!clientId && clients[0]) setClientId(String(clients[0].id));
  }, [clients, clientId]);

  useEffect(() => {
    const client = clients.find((c) => String(c.id) === clientId);
    const stored = loadAgentSession(clientId);
    if (stored.length) {
      setMessages(stored);
      return;
    }
    const welcome = defaultAgentWelcome(client?.name);
    setMessages(welcome);
    saveAgentSession(clientId, welcome);
  }, [clientId, clients]);

  useEffect(() => {
    if (bodyRef.current) bodyRef.current.scrollTop = bodyRef.current.scrollHeight;
  }, [messages, open, busy]);

  async function send(text: string) {
    const next = text.trim();
    if (!next || busy) return;
    const history = [...messages, { role: "user" as const, content: next, at: new Date().toISOString() }];
    setMessages(history);
    saveAgentSession(clientId, history);
    setQ("");
    setBusy(true);
    try {
      const apiMessages = history.map((m) => ({
        role: m.role === "bot" ? "assistant" : "user",
        content: m.content,
      }));
      const body = await api<{ reply: string }>("/v1/agent/chat", {
        method: "POST",
        body: {
          messages: apiMessages,
          language: "en",
          clientId: clientId ? Number(clientId) : undefined,
        },
      });
      const withReply = [
        ...history,
        { role: "bot" as const, content: body.reply, at: new Date().toISOString() },
      ];
      setMessages(withReply);
      saveAgentSession(clientId, withReply);
    } catch (err) {
      const code = (err as ApiError).code || "failed";
      const hint =
        code === "azure_openai_failed"
          ? "Assistant is temporarily unavailable. Try again in a moment."
          : `Error: ${code}`;
      const withErr = [...history, { role: "bot" as const, content: hint, at: new Date().toISOString() }];
      setMessages(withErr);
      saveAgentSession(clientId, withErr);
    } finally {
      setBusy(false);
    }
  }

  function clearSession() {
    const welcome = defaultAgentWelcome(selected?.name);
    setMessages(welcome);
    saveAgentSession(clientId, welcome);
  }

  async function copyTranscript() {
    const transcript = messages
      .map((m) => `${m.role === "user" ? "You" : "Astro Agent"}:\n${m.content}`)
      .join("\n\n---\n\n");
    try {
      await navigator.clipboard.writeText(transcript);
      setCopiedAll(true);
      window.setTimeout(() => setCopiedAll(false), 1400);
    } catch {
      // ignore
    }
  }

  return (
    <>
      <button type="button" className="agent-fab" onClick={() => setOpen((v) => !v)} aria-expanded={open}>
        ✦ <span>Agent</span>
      </button>
      <div className={`agent-chat ${open ? "open" : ""}`} role="dialog" aria-label="Astro Agent">
        <div className="agent-chat-head">
          <div>
            <strong>Astro Agent</strong>
            <div className="agent-chat-sub">
              {selected ? `${selected.name} · chart on` : "No client attached"}
            </div>
          </div>
          <div className="agent-chat-actions">
            <button type="button" className="agent-icon-btn" onClick={() => void copyTranscript()} title="Copy chat">
              {copiedAll ? "✓" : "⧉"}
            </button>
            <button type="button" className="agent-icon-btn" onClick={clearSession} title="New chat">
              +
            </button>
            <button type="button" className="agent-icon-btn" onClick={() => setOpen(false)} title="Close">
              ✕
            </button>
          </div>
        </div>

        <div className="agent-chat-scope">
          <label className="sr-only" htmlFor="agent-client">
            Client
          </label>
          <select id="agent-client" value={clientId} onChange={(e) => setClientId(e.target.value)}>
            <option value="">No client scope</option>
            {clients.map((c) => (
              <option key={c.id} value={String(c.id)}>
                {c.name}
              </option>
            ))}
          </select>
        </div>

        <div className="agent-chat-body" ref={bodyRef}>
          {messages.map((m, i) => (
            <div key={`${m.at || i}-${i}`} className={`agent-msg-row ${m.role}`}>
              <div className={`agent-msg ${m.role}`}>
                {m.role === "bot" ? (
                  <>
                    <div className="agent-msg-meta">
                      <span>Astro Agent</span>
                      <CopyButton text={m.content} />
                    </div>
                    <RichText content={m.content} />
                  </>
                ) : (
                  <p className="agent-rich-p" style={{ margin: 0 }}>
                    {m.content}
                  </p>
                )}
              </div>
            </div>
          ))}
          {busy ? (
            <div className="agent-msg-row bot">
              <div className="agent-msg bot agent-typing">
                <span />
                <span />
                <span />
              </div>
            </div>
          ) : null}
        </div>

        {!busy && messages.length <= 2 ? (
          <div className="agent-chat-quick">
            {QUICK_PROMPTS.map((prompt) => (
              <button key={prompt} type="button" className="chip" onClick={() => void send(prompt)}>
                {prompt}
              </button>
            ))}
          </div>
        ) : null}

        <form
          className="agent-chat-form"
          onSubmit={(e) => {
            e.preventDefault();
            void send(q);
          }}
        >
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder={selected ? `Ask about ${selected.name.split(" ")[0]}'s future…` : "Ask…"}
            disabled={busy}
          />
          <button className="btn btn-primary" type="submit" disabled={busy || !q.trim()}>
            Send
          </button>
        </form>
      </div>
    </>
  );
}
