import { useEffect, useMemo, useState } from "react";
import { listScripts, addScript, deleteScript } from "@/lib/api";
import { Plus, Trash2, Copy, Download, X } from "lucide-react";
import { toast } from "sonner";

const LANGS = ["powershell", "python", "cmd", "bash"];

export default function Vault() {
  const [items, setItems] = useState([]);
  const [q, setQ] = useState("");
  const [langFilter, setLangFilter] = useState("all");
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ title: "", language: "powershell", code: "", tags: "", description: "" });

  const load = () => listScripts().then(setItems).catch(() => toast.error("Load failed"));
  useEffect(() => { load(); }, []);

  const filtered = useMemo(() => items.filter(s =>
    (langFilter === "all" || s.language === langFilter) &&
    (!q || s.title.toLowerCase().includes(q.toLowerCase()) ||
      (s.tags || []).some(t => t.toLowerCase().includes(q.toLowerCase())))
  ), [items, q, langFilter]);

  const submit = async (e) => {
    e.preventDefault();
    if (!form.title.trim() || !form.code.trim()) return toast.error("Title and code required");
    try {
      await addScript({
        title: form.title,
        language: form.language,
        code: form.code,
        tags: form.tags.split(",").map(t => t.trim()).filter(Boolean),
        description: form.description,
      });
      setForm({ title: "", language: "powershell", code: "", tags: "", description: "" });
      setShowForm(false);
      toast.success("Saved");
      load();
    } catch { toast.error("Save failed"); }
  };

  const copy = async (code) => {
    try { await navigator.clipboard.writeText(code); toast.success("Copied"); }
    catch { toast.error("Copy failed"); }
  };

  const download = (s) => {
    const ext = { powershell: "ps1", python: "py", cmd: "bat", bash: "sh" }[s.language] || "txt";
    const blob = new Blob([s.code], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${s.title.replace(/[^a-z0-9_-]+/gi, "_")}.${ext}`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const remove = async (id) => {
    if (!confirm("Delete this script?")) return;
    await deleteScript(id); toast.success("Deleted"); load();
  };

  return (
    <div className="page-wrap">
      <div className="title-bar">
        <span className="glow">PC-ASSISTANT :: SCRIPT VAULT</span>
        <span style={{ flex: 1 }} />
        <button className="btn-term" onClick={() => setShowForm(v => !v)} data-testid="new-script-btn">
          {showForm ? <X size={12} style={{ marginRight: 4, display: "inline" }} /> : <Plus size={12} style={{ marginRight: 4, display: "inline" }} />}
          {showForm ? "Close" : "New Script"}
        </button>
      </div>

      {showForm && (
        <form onSubmit={submit} style={{ padding: 16, borderBottom: "1px solid var(--border-c)", background: "var(--surface)", display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
          <input className="input-flat" placeholder="Title" value={form.title} onChange={e => setForm({...form, title: e.target.value})} data-testid="vault-title" />
          <select className="input-flat" value={form.language} onChange={e => setForm({...form, language: e.target.value})} data-testid="vault-lang">
            {LANGS.map(l => <option key={l} value={l}>{l}</option>)}
          </select>
          <input className="input-flat" placeholder="Tags (comma-separated)" value={form.tags} onChange={e => setForm({...form, tags: e.target.value})} data-testid="vault-tags" style={{ gridColumn: "span 2" }} />
          <input className="input-flat" placeholder="Description (optional)" value={form.description} onChange={e => setForm({...form, description: e.target.value})} data-testid="vault-desc" style={{ gridColumn: "span 2" }} />
          <textarea className="input-flat" placeholder="Paste your code here..." value={form.code} onChange={e => setForm({...form, code: e.target.value})} rows={8} data-testid="vault-code" style={{ gridColumn: "span 2", fontFamily: "'JetBrains Mono', monospace" }} />
          <button type="submit" className="btn-term" data-testid="vault-save" style={{ gridColumn: "span 2", justifySelf: "start" }}>
            <Plus size={12} style={{ marginRight: 4, display: "inline" }} /> Save Script
          </button>
        </form>
      )}

      <div style={{ display: "flex", gap: 8, padding: "10px 20px", borderBottom: "1px solid var(--border-c)", alignItems: "center" }}>
        <input className="input-flat" placeholder="search title/tags..." value={q} onChange={e => setQ(e.target.value)} style={{ maxWidth: 400 }} data-testid="vault-search" />
        <select className="input-flat" value={langFilter} onChange={e => setLangFilter(e.target.value)} data-testid="vault-lang-filter" style={{ maxWidth: 180 }}>
          <option value="all">all languages</option>
          {LANGS.map(l => <option key={l} value={l}>{l}</option>)}
        </select>
      </div>

      <div className="page-body" style={{ padding: 16 }}>
        {filtered.length === 0 && (
          <div style={{ color: "var(--muted-fg)", padding: 20 }} data-testid="vault-empty">
            &gt;_ Vault is empty. Save AI-generated scripts from the Chat tab, or add one manually.
          </div>
        )}
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(420px, 1fr))", gap: 12 }}>
          {filtered.map(s => (
            <div key={s.id} className="card" data-testid={`script-${s.id}`}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", marginBottom: 6 }}>
                <div className="font-tech glow" style={{ color: "var(--primary)", fontSize: 15, textTransform: "uppercase", letterSpacing: "0.08em" }}>
                  {s.title}
                </div>
                <span className="tag-chip">{s.language}</span>
              </div>
              {s.description && <div style={{ fontSize: 12, color: "var(--muted-fg)", marginBottom: 6 }}>{s.description}</div>}
              {(s.tags || []).length > 0 && (
                <div style={{ marginBottom: 6 }}>
                  {s.tags.map(t => <span key={t} className="tag-chip">{t}</span>)}
                </div>
              )}
              <pre style={{ maxHeight: 180 }}>{s.code}</pre>
              <div style={{ display: "flex", gap: 6, marginTop: 8 }}>
                <button className="btn-term" style={{ padding: "2px 8px", fontSize: 10 }} onClick={() => copy(s.code)} data-testid={`copy-${s.id}`}>
                  <Copy size={11} style={{ marginRight: 4, display: "inline" }} /> Copy
                </button>
                <button className="btn-term btn-amber" style={{ padding: "2px 8px", fontSize: 10 }} onClick={() => download(s)} data-testid={`dl-${s.id}`}>
                  <Download size={11} style={{ marginRight: 4, display: "inline" }} /> Download
                </button>
                <button className="btn-term btn-danger" style={{ padding: "2px 8px", fontSize: 10 }} onClick={() => remove(s.id)} data-testid={`del-${s.id}`}>
                  <Trash2 size={11} style={{ marginRight: 4, display: "inline" }} /> Delete
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
