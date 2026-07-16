import { useMemo, useState } from "react";
import { COMMANDS, CATEGORIES } from "@/data/commands";
import { Search, Copy } from "lucide-react";
import { toast } from "sonner";

export default function Library() {
  const [q, setQ] = useState("");
  const [cat, setCat] = useState("All");

  const filtered = useMemo(() => {
    const lower = q.toLowerCase();
    return COMMANDS.filter(([n, c, d]) =>
      (cat === "All" || c === cat) &&
      (n.toLowerCase().includes(lower) || d.toLowerCase().includes(lower))
    );
  }, [q, cat]);

  const copy = async (name) => {
    try { await navigator.clipboard.writeText(name); toast.success(`Copied: ${name}`); }
    catch { toast.error("Copy failed"); }
  };

  return (
    <div className="page-wrap">
      <div className="title-bar">
        <span className="glow">PC-ASSISTANT :: COMMAND LIBRARY</span>
        <span style={{ flex: 1 }} />
        <span style={{ color: "var(--muted-fg)", fontSize: 11, letterSpacing: "0.15em" }}>
          {filtered.length} / {COMMANDS.length} COMMANDS
        </span>
      </div>

      <div style={{ display: "flex", gap: 12, padding: "12px 20px", borderBottom: "1px solid var(--border-c)", background: "var(--surface)" }}>
        <div style={{ position: "relative", flex: 1, maxWidth: 480 }}>
          <Search size={14} style={{ position: "absolute", left: 10, top: 12, color: "var(--muted-fg)" }} />
          <input
            className="input-flat"
            style={{ paddingLeft: 32 }}
            placeholder="search commands..."
            value={q}
            onChange={e => setQ(e.target.value)}
            data-testid="library-search"
          />
        </div>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
          {CATEGORIES.map(c => (
            <button
              key={c}
              className={`btn-term ${cat === c ? "" : "btn-amber"}`}
              style={{ padding: "4px 10px", fontSize: 11, borderColor: cat === c ? "var(--primary)" : "rgba(0,255,65,0.25)", color: cat === c ? "var(--primary)" : "var(--muted-fg)" }}
              onClick={() => setCat(c)}
              data-testid={`filter-${c}`}
            >{c}</button>
          ))}
        </div>
      </div>

      <div className="page-body">
        {filtered.length === 0 && (
          <div style={{ padding: 40, color: "var(--muted-fg)" }} data-testid="library-empty">
            &gt;_ No matches. Try a different search.
          </div>
        )}
        {filtered.map(([n, c, d], i) => (
          <div key={i} className="cmd-row" onClick={() => copy(n)} data-testid={`cmd-row-${i}`} title="Click to copy">
            <div className="cmd-name">{n}</div>
            <div className="cmd-desc">{d}</div>
            <div className="cmd-cat" style={{ display: "flex", alignItems: "center", gap: 8, justifyContent: "flex-end" }}>
              <span>{c}</span>
              <Copy size={12} />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
