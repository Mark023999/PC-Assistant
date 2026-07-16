import { useEffect, useRef, useState } from "react";
import { streamChat, getHistory, clearHistory, addScript } from "@/lib/api";
import { Send, Mic, MicOff, Save, Copy, Trash2, ChevronRight } from "lucide-react";
import { toast } from "sonner";

// Stable session id per browser
function getSessionId() {
  let id = localStorage.getItem("pc-assistant-sid");
  if (!id) { id = `sid_${Math.random().toString(36).slice(2)}_${Date.now()}`; localStorage.setItem("pc-assistant-sid", id); }
  return id;
}

// Split assistant text into text + fenced code segments
function segment(md) {
  const parts = [];
  const re = /```(\w+)?\n([\s\S]*?)```/g;
  let last = 0, m;
  while ((m = re.exec(md))) {
    if (m.index > last) parts.push({ t: "text", v: md.slice(last, m.index) });
    parts.push({ t: "code", lang: m[1] || "text", v: m[2] });
    last = m.index + m[0].length;
  }
  if (last < md.length) parts.push({ t: "text", v: md.slice(last) });
  return parts;
}

const CodeBlock = ({ lang, code }) => {
  const save = async () => {
    const title = prompt("Title for this script?", `${lang} script`);
    if (!title) return;
    try {
      await addScript({ title, language: lang, code, tags: [lang], description: "" });
      toast.success("Saved to Script Vault");
    } catch { toast.error("Save failed"); }
  };
  const copy = async () => {
    try { await navigator.clipboard.writeText(code); toast.success("Copied"); }
    catch { toast.error("Copy failed"); }
  };
  return (
    <div style={{ marginTop: 8 }} data-testid="code-block">
      <div style={{
        display: "flex", justifyContent: "space-between", alignItems: "center",
        borderBottom: "1px solid var(--border-c)", padding: "4px 8px",
        background: "#050b06", fontSize: 11, textTransform: "uppercase", letterSpacing: "0.16em",
        color: "var(--accent)", fontFamily: "'Share Tech Mono', monospace"
      }}>
        <span>{lang}</span>
        <div style={{ display: "flex", gap: 8 }}>
          <button className="btn-term" style={{ padding: "2px 8px", fontSize: 10 }} onClick={copy} data-testid="copy-code-btn">
            <Copy size={11} style={{ marginRight: 4, display: "inline" }} /> Copy
          </button>
          <button className="btn-term btn-amber" style={{ padding: "2px 8px", fontSize: 10 }} onClick={save} data-testid="save-code-btn">
            <Save size={11} style={{ marginRight: 4, display: "inline" }} /> Save
          </button>
        </div>
      </div>
      <pre style={{ margin: 0 }}>{code}</pre>
    </div>
  );
};

export default function Chat() {
  const [sid] = useState(getSessionId);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [listening, setListening] = useState(false);
  const bodyRef = useRef(null);
  const recognitionRef = useRef(null);

  // Load history
  useEffect(() => {
    getHistory(sid).then(msgs => setMessages(msgs.map(m => ({ role: m.role, content: m.content })))).catch(() => {});
  }, [sid]);

  // Auto-scroll
  useEffect(() => {
    if (bodyRef.current) bodyRef.current.scrollTop = bodyRef.current.scrollHeight;
  }, [messages, busy]);

  const send = async () => {
    const text = input.trim();
    if (!text || busy) return;
    setInput("");
    setMessages(m => [...m, { role: "user", content: text }, { role: "assistant", content: "" }]);
    setBusy(true);
    try {
      let buf = "";
      for await (const chunk of streamChat(sid, text)) {
        buf += chunk;
        setMessages(m => {
          const c = [...m];
          c[c.length - 1] = { role: "assistant", content: buf };
          return c;
        });
      }
    } catch (e) {
      setMessages(m => {
        const c = [...m];
        c[c.length - 1] = { role: "assistant", content: `⚠️ ${e.message || e}` };
        return c;
      });
    } finally { setBusy(false); }
  };

  const onKey = (e) => {
    if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(); }
  };

  const toggleMic = () => {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) { toast.error("Voice not supported in this browser"); return; }
    if (listening) { recognitionRef.current?.stop(); return; }
    const rec = new SR();
    rec.lang = "en-US";
    rec.interimResults = true;
    rec.continuous = false;
    rec.onstart = () => setListening(true);
    rec.onend = () => setListening(false);
    rec.onresult = (ev) => {
      let t = "";
      for (const r of ev.results) t += r[0].transcript;
      setInput(t);
    };
    rec.onerror = () => { setListening(false); toast.error("Voice input failed"); };
    recognitionRef.current = rec;
    rec.start();
  };

  const clear = async () => {
    await clearHistory(sid);
    setMessages([]);
    toast.success("Session cleared");
  };

  return (
    <div className="page-wrap">
      <div className="title-bar">
        <ChevronRight size={16} className="glow" />
        <span className="glow">PC-ASSISTANT :: CHAT</span>
        <span style={{ flex: 1 }} />
        <button className="btn-term btn-danger" onClick={clear} data-testid="clear-chat-btn">
          <Trash2 size={12} style={{ marginRight: 6, display: "inline" }} /> Clear
        </button>
      </div>

      <div className="page-body" ref={bodyRef}>
        <div className="chat-scroll">
          {messages.length === 0 && (
            <div style={{ color: "var(--muted-fg)", padding: 40, maxWidth: 800 }}>
              <div className="font-tech glow" style={{ fontSize: 26, letterSpacing: "0.15em", marginBottom: 12 }}>
                &gt; SESSION READY
              </div>
              <p style={{ lineHeight: 1.7, fontSize: 14 }}>
                Ask me to write PowerShell / Python / CMD scripts, help with Excel & Word,
                explain Windows internals, or draft `/commands` for your local assistant.
                <br /><br />
                Try:
                <br />• <span style={{ color: "var(--primary)" }}>Write a PowerShell script to find files larger than 1GB</span>
                <br />• <span style={{ color: "var(--primary)" }}>How do I open Wi-Fi settings from a script?</span>
                <br />• <span style={{ color: "var(--primary)" }}>Python code to rename all .jpg files in a folder to date-based names</span>
              </p>
            </div>
          )}
          {messages.map((m, i) => (
            <div key={i} className={`msg ${m.role}`} data-testid={`msg-${m.role}`}>
              <div className="head">{m.role === "user" ? ">_ YOU" : ">_ AI"}</div>
              <div className="body">
                {m.role === "assistant"
                  ? segment(m.content).map((p, j) => p.t === "code"
                      ? <CodeBlock key={j} lang={p.lang} code={p.v} />
                      : <span key={j}>{p.v}</span>)
                  : m.content}
                {busy && m.role === "assistant" && i === messages.length - 1 && <span className="cursor" />}
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="chat-input-wrap">
        <span className="prompt-prefix">&gt;_</span>
        <textarea
          className="chat-input"
          placeholder="Type a task or /command — Enter to send, Shift+Enter for newline"
          value={input}
          onChange={e => setInput(e.target.value)}
          onKeyDown={onKey}
          rows={1}
          data-testid="chat-input"
        />
        <button
          className={`btn-term ${listening ? "btn-danger" : ""}`}
          onClick={toggleMic}
          title="Voice input"
          data-testid="mic-btn"
        >
          {listening ? <MicOff size={14} /> : <Mic size={14} />}
        </button>
        <button className="btn-term" onClick={send} disabled={busy || !input.trim()} data-testid="send-btn">
          <Send size={14} style={{ marginRight: 4, display: "inline" }} /> Send
        </button>
      </div>
    </div>
  );
}
