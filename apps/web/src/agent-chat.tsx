import { useEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { api, type ApiError } from "./api";
import { useAuth } from "./auth";

type AgentMsg = { role: "user" | "bot"; content: string; at?: string };

function localKey(userId: number | string | undefined, clientId: string) {
  return `astro-office:agent-history:u${userId || "anon"}:c${clientId || "0"}`;
}

function defaultAgentWelcome(clientName?: string): AgentMsg[] {
  return [
    {
      role: "bot",
      at: new Date().toISOString(),
      content: clientName
        ? `**${clientName}** — chart attached. This chat is saved for this profile.\n\nAsk about:\n- Career timing (next 12 months)\n- Marriage / relationships\n- Health caution periods\n- Current dasha theme\n\nI already have birth details and will remember this conversation.`
        : "Select a client profile to open that person's agent history and attach their kundli.",
    },
  ];
}

function readLocal(userId: number | string | undefined, clientId: string): AgentMsg[] {
  try {
    const raw = localStorage.getItem(localKey(userId, clientId));
    if (!raw) {
      // migrate older sessionStorage keys
      const legacy = sessionStorage.getItem(`astro-office:agent-session:${clientId || "none"}`);
      if (!legacy) return [];
      const parsed = JSON.parse(legacy);
      return Array.isArray(parsed) ? parsed : [];
    }
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeLocal(userId: number | string | undefined, clientId: string, messages: AgentMsg[]) {
  try {
    localStorage.setItem(localKey(userId, clientId), JSON.stringify(messages.slice(-80)));
  } catch {
    // ignore quota
  }
}

function fmtTime(iso?: string) {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function sameDay(a?: string, b?: string) {
  if (!a || !b) return true;
  return a.slice(0, 10) === b.slice(0, 10);
}

function dayLabel(iso?: string) {
  if (!iso) return "Earlier";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "Earlier";
  const today = new Date();
  const yday = new Date();
  yday.setDate(today.getDate() - 1);
  if (d.toDateString() === today.toDateString()) return "Today";
  if (d.toDateString() === yday.toDateString()) return "Yesterday";
  return d.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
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

function meaningfulCount(messages: AgentMsg[]) {
  return messages.filter((m) => m.role === "user" || (m.role === "bot" && !m.content.includes("chart attached"))).length;
}

export function AgentFab() {
  const { user, clients } = useAuth();
  const [open, setOpen] = useState(false);
  const [clientId, setClientId] = useState<string>("");
  const [messages, setMessages] = useState<AgentMsg[]>([]);
  const [loadingHistory, setLoadingHistory] = useState(false);
  const [historyMeta, setHistoryMeta] = useState<{ turns: number; updatedAt: string | null }>({
    turns: 0,
    updatedAt: null,
  });
  const [q, setQ] = useState("");
  const [busy, setBusy] = useState(false);
  const [copiedAll, setCopiedAll] = useState(false);
  const bodyRef = useRef<HTMLDivElement>(null);
  const skipScrollRef = useRef(false);
  const selected = clients.find((c) => String(c.id) === clientId);

  useEffect(() => {
    if (!clientId && clients[0]) setClientId(String(clients[0].id));
  }, [clients, clientId]);

  useEffect(() => {
    let cancelled = false;
    async function loadHistory() {
      setLoadingHistory(true);
      const local = readLocal(user?.id, clientId);
      // Show local immediately while server loads.
      if (local.length) {
        setMessages(local);
        setHistoryMeta({ turns: meaningfulCount(local), updatedAt: local[local.length - 1]?.at || null });
      }

      try {
        const qs = clientId ? `?clientId=${encodeURIComponent(clientId)}` : "";
        const body = await api<{ messages: AgentMsg[]; updatedAt: string | null }>(`/v1/agent/history${qs}`);
        if (cancelled) return;
        const remote = Array.isArray(body.messages) ? body.messages : [];
        if (remote.length) {
          setMessages(remote);
          writeLocal(user?.id, clientId, remote);
          setHistoryMeta({ turns: meaningfulCount(remote), updatedAt: body.updatedAt || remote[remote.length - 1]?.at || null });
        } else if (!local.length) {
          const welcome = defaultAgentWelcome(selected?.name);
          setMessages(welcome);
          writeLocal(user?.id, clientId, welcome);
          setHistoryMeta({ turns: 0, updatedAt: null });
        } else {
          // Keep local; sync up to server so other devices get it later.
          void api("/v1/agent/history", {
            method: "PUT",
            body: { clientId: clientId ? Number(clientId) : 0, messages: local },
          }).catch(() => undefined);
        }
      } catch {
        if (cancelled) return;
        if (!local.length) {
          const welcome = defaultAgentWelcome(selected?.name);
          setMessages(welcome);
          writeLocal(user?.id, clientId, welcome);
          setHistoryMeta({ turns: 0, updatedAt: null });
        }
      } finally {
        if (!cancelled) setLoadingHistory(false);
      }
    }
    void loadHistory();
    return () => {
      cancelled = true;
    };
    // Only reload when the selected profile changes — not when clients array identity changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [clientId, user?.id]);

  useEffect(() => {
    if (!bodyRef.current || skipScrollRef.current) return;
    bodyRef.current.scrollTop = bodyRef.current.scrollHeight;
  }, [messages, open, busy, loadingHistory]);

  useEffect(() => {
    document.body.classList.toggle("agent-lock", open);
    return () => document.body.classList.remove("agent-lock");
  }, [open]);

  async function persist(next: AgentMsg[]) {
    writeLocal(user?.id, clientId, next);
    setHistoryMeta({ turns: meaningfulCount(next), updatedAt: next[next.length - 1]?.at || null });
    try {
      await api("/v1/agent/history", {
        method: "PUT",
        body: { clientId: clientId ? Number(clientId) : 0, messages: next },
      });
    } catch {
      // local copy remains
    }
  }

  async function send(text: string) {
    const next = text.trim();
    if (!next || busy) return;
    const history = [...messages, { role: "user" as const, content: next, at: new Date().toISOString() }];
    setMessages(history);
    writeLocal(user?.id, clientId, history);
    setQ("");
    setBusy(true);
    try {
      const apiMessages = history.slice(-40).map((m) => ({
        role: m.role === "bot" ? "assistant" : "user",
        content: m.content,
        at: m.at,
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
      await persist(withReply);
    } catch (err) {
      const code = (err as ApiError).code || "failed";
      const hint =
        code === "azure_openai_failed"
          ? "Assistant is temporarily unavailable. Try again in a moment."
          : `Error: ${code}`;
      const withErr = [...history, { role: "bot" as const, content: hint, at: new Date().toISOString() }];
      setMessages(withErr);
      await persist(withErr);
    } finally {
      setBusy(false);
    }
  }

  async function clearSession() {
    const welcome = defaultAgentWelcome(selected?.name);
    setMessages(welcome);
    writeLocal(user?.id, clientId, welcome);
    setHistoryMeta({ turns: 0, updatedAt: null });
    try {
      const qs = clientId ? `?clientId=${encodeURIComponent(clientId)}` : "";
      await api(`/v1/agent/history${qs}`, { method: "DELETE" });
      await api("/v1/agent/history", {
        method: "PUT",
        body: { clientId: clientId ? Number(clientId) : 0, messages: welcome },
      });
    } catch {
      // ignore
    }
  }

  async function copyTranscript() {
    const transcript = messages
      .map((m) => `${m.role === "user" ? "You" : "Astro Agent"} (${fmtTime(m.at)}):\n${m.content}`)
      .join("\n\n---\n\n");
    try {
      await navigator.clipboard.writeText(transcript);
      setCopiedAll(true);
      window.setTimeout(() => setCopiedAll(false), 1400);
    } catch {
      // ignore
    }
  }

  const showQuick = !busy && !loadingHistory && historyMeta.turns === 0;

  const ui = (
    <>
      <button
        type="button"
        className={`agent-fab ${open ? "agent-open" : ""}`}
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
      >
        ✦ <span>Agent</span>
      </button>
      <div className={`agent-chat ${open ? "open" : ""}`} role="dialog" aria-label="Astro Agent" aria-modal={open}>
        <div className="agent-chat-head">
          <div>
            <strong>Astro Agent</strong>
            <div className="agent-chat-sub">
              {selected
                ? `${selected.name} · ${historyMeta.turns ? `${historyMeta.turns} saved turns` : "new session"}`
                : "No client attached"}
            </div>
          </div>
          <div className="agent-chat-actions">
            <button type="button" className="agent-icon-btn" onClick={() => void copyTranscript()} title="Copy chat">
              {copiedAll ? "✓" : "⧉"}
            </button>
            <button type="button" className="agent-icon-btn" onClick={() => void clearSession()} title="New chat for this client">
              +
            </button>
            <button type="button" className="agent-icon-btn" onClick={() => setOpen(false)} title="Close">
              ✕
            </button>
          </div>
        </div>

        <div className="agent-chat-scope">
          <label htmlFor="agent-client">Client profile</label>
          <select
            id="agent-client"
            value={clientId}
            onChange={(e) => {
              skipScrollRef.current = false;
              setClientId(e.target.value);
            }}
          >
            <option value="">No client scope</option>
            {clients.map((c) => (
              <option key={c.id} value={String(c.id)}>
                {c.name}
              </option>
            ))}
          </select>
          <p className="agent-chat-scope-hint">
            {loadingHistory
              ? "Loading this profile’s chat history…"
              : historyMeta.turns > 0
                ? `Continuing previous chat${historyMeta.updatedAt ? ` · last ${fmtTime(historyMeta.updatedAt)}` : ""}`
                : "Fresh conversation for this profile — answers stay in history"}
          </p>
        </div>

        <div className="agent-chat-body" ref={bodyRef}>
          {historyMeta.turns > 0 ? (
            <div className="agent-history-banner">
              Showing saved history for <strong>{selected?.name || "this profile"}</strong>
            </div>
          ) : null}

          {messages.map((m, i) => {
            const prev = messages[i - 1];
            const showDay = i === 0 || !sameDay(prev?.at, m.at);
            return (
              <div key={`${m.at || "t"}-${i}`}>
                {showDay ? <div className="agent-day-sep">{dayLabel(m.at)}</div> : null}
                <div className={`agent-msg-row ${m.role}`}>
                  <div className={`agent-msg ${m.role}`}>
                    {m.role === "bot" ? (
                      <>
                        <div className="agent-msg-meta">
                          <span>Astro Agent{m.at ? ` · ${fmtTime(m.at)}` : ""}</span>
                          <CopyButton text={m.content} />
                        </div>
                        <RichText content={m.content} />
                      </>
                    ) : (
                      <>
                        <div className="agent-msg-meta user-meta">
                          <span>You{m.at ? ` · ${fmtTime(m.at)}` : ""}</span>
                        </div>
                        <p className="agent-rich-p" style={{ margin: 0 }}>
                          {m.content}
                        </p>
                      </>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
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

        {showQuick ? (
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
            placeholder={
              selected
                ? historyMeta.turns
                  ? `Continue with ${selected.name.split(" ")[0]}…`
                  : `Ask about ${selected.name.split(" ")[0]}'s future…`
                : "Ask…"
            }
            disabled={busy || loadingHistory}
          />
          <button className="btn btn-primary" type="submit" disabled={busy || loadingHistory || !q.trim()}>
            Send
          </button>
        </form>
      </div>
    </>
  );

  return createPortal(ui, document.body);
}
