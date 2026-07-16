import { useEffect, useState } from "react";
import { listContacts, addContact, updateContact, deleteContact } from "@/lib/api";
import { Plus, Trash2, Pencil, X, Phone, Mail, User } from "lucide-react";
import { toast } from "sonner";

const empty = { name: "", phone: "", email: "", note: "" };

export default function Contacts() {
  const [items, setItems] = useState([]);
  const [form, setForm] = useState(empty);
  const [editingId, setEditingId] = useState(null);
  const [q, setQ] = useState("");

  const load = () => listContacts().then(setItems).catch(() => toast.error("Load failed"));
  useEffect(() => { load(); }, []);

  const submit = async (e) => {
    e.preventDefault();
    if (!form.name.trim()) return toast.error("Name required");
    try {
      if (editingId) { await updateContact(editingId, form); toast.success("Updated"); }
      else { await addContact(form); toast.success("Added"); }
      setForm(empty); setEditingId(null); load();
    } catch { toast.error("Save failed"); }
  };

  const edit = (c) => { setForm({ name: c.name, phone: c.phone || "", email: c.email || "", note: c.note || "" }); setEditingId(c.id); };
  const remove = async (id) => {
    if (!confirm("Delete this contact?")) return;
    await deleteContact(id); toast.success("Removed"); load();
  };

  const filtered = items.filter(c =>
    !q || c.name.toLowerCase().includes(q.toLowerCase()) ||
    (c.phone || "").includes(q) || (c.email || "").toLowerCase().includes(q.toLowerCase())
  );

  return (
    <div className="page-wrap">
      <div className="title-bar">
        <span className="glow">PC-ASSISTANT :: CONTACTS</span>
        <span style={{ flex: 1 }} />
        <span style={{ color: "var(--muted-fg)", fontSize: 11, letterSpacing: "0.15em" }}>
          {filtered.length} STORED
        </span>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "360px 1fr", height: "100%", overflow: "hidden" }}>
        {/* Form */}
        <div style={{ borderRight: "1px solid var(--border-c)", padding: 20, background: "var(--surface)", overflow: "auto" }}>
          <div className="font-tech" style={{ color: "var(--accent)", letterSpacing: "0.16em", fontSize: 13, marginBottom: 14, textTransform: "uppercase" }}>
            {editingId ? "> Edit contact" : "> New contact"}
          </div>
          <form onSubmit={submit} style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            <input className="input-flat" placeholder="Name" value={form.name} onChange={e => setForm({...form, name: e.target.value})} data-testid="contact-name" />
            <input className="input-flat" placeholder="Phone (e.g. 9876543210)" value={form.phone} onChange={e => setForm({...form, phone: e.target.value})} data-testid="contact-phone" />
            <input className="input-flat" placeholder="Email" value={form.email} onChange={e => setForm({...form, email: e.target.value})} data-testid="contact-email" />
            <textarea className="input-flat" placeholder="Note" rows={3} value={form.note} onChange={e => setForm({...form, note: e.target.value})} data-testid="contact-note" />
            <div style={{ display: "flex", gap: 8 }}>
              <button type="submit" className="btn-term" data-testid="contact-submit">
                <Plus size={12} style={{ marginRight: 4, display: "inline" }} />
                {editingId ? "Update" : "Add"}
              </button>
              {editingId && (
                <button type="button" className="btn-term btn-danger" onClick={() => { setForm(empty); setEditingId(null); }} data-testid="contact-cancel">
                  <X size={12} style={{ marginRight: 4, display: "inline" }} /> Cancel
                </button>
              )}
            </div>
          </form>
        </div>

        {/* List */}
        <div style={{ overflow: "auto", padding: 16 }}>
          <input
            className="input-flat"
            placeholder="filter contacts..."
            value={q}
            onChange={e => setQ(e.target.value)}
            style={{ marginBottom: 16, maxWidth: 400 }}
            data-testid="contact-search"
          />
          {filtered.length === 0 && (
            <div style={{ color: "var(--muted-fg)", padding: 20 }} data-testid="contacts-empty">
              &gt;_ No contacts. Add one on the left.
            </div>
          )}
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(320px, 1fr))", gap: 12 }}>
            {filtered.map(c => (
              <div key={c.id} className="card" data-testid={`contact-${c.id}`}>
                <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 8 }}>
                  <User size={14} color="var(--primary)" />
                  <div className="font-tech glow" style={{ fontSize: 15, color: "var(--primary)", textTransform: "uppercase", letterSpacing: "0.08em" }}>
                    {c.name}
                  </div>
                </div>
                {c.phone && <div style={{ fontSize: 13, color: "var(--text)", display: "flex", alignItems: "center", gap: 8 }}><Phone size={11} /> {c.phone}</div>}
                {c.email && <div style={{ fontSize: 13, color: "var(--text)", display: "flex", alignItems: "center", gap: 8 }}><Mail size={11} /> {c.email}</div>}
                {c.note && <div style={{ fontSize: 12, color: "var(--muted-fg)", marginTop: 6 }}>{c.note}</div>}
                <div style={{ display: "flex", gap: 6, marginTop: 10 }}>
                  <button className="btn-term" style={{ padding: "2px 8px", fontSize: 10 }} onClick={() => edit(c)} data-testid={`edit-${c.id}`}>
                    <Pencil size={11} style={{ marginRight: 4, display: "inline" }} /> Edit
                  </button>
                  <button className="btn-term btn-danger" style={{ padding: "2px 8px", fontSize: 10 }} onClick={() => remove(c.id)} data-testid={`del-${c.id}`}>
                    <Trash2 size={11} style={{ marginRight: 4, display: "inline" }} /> Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
