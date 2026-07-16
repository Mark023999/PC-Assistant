import axios from "axios";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
export const API = `${BACKEND_URL}/api`;

export const api = axios.create({ baseURL: API });

// Streaming chat helper — returns an async iterator of text chunks
export async function* streamChat(sessionId, message) {
  const resp = await fetch(`${API}/chat`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ session_id: sessionId, message }),
  });
  if (!resp.ok || !resp.body) {
    yield `\n⚠️ Chat request failed (${resp.status})`;
    return;
  }
  const reader = resp.body.getReader();
  const decoder = new TextDecoder();
  while (true) {
    const { value, done } = await reader.read();
    if (done) break;
    if (value) yield decoder.decode(value, { stream: true });
  }
}

// ── Contacts ───────────────────────────────────────────────
export const listContacts   = () => api.get("/contacts").then(r => r.data);
export const addContact     = (c) => api.post("/contacts", c).then(r => r.data);
export const updateContact  = (id, c) => api.put(`/contacts/${id}`, c).then(r => r.data);
export const deleteContact  = (id) => api.delete(`/contacts/${id}`).then(r => r.data);

// ── Scripts ────────────────────────────────────────────────
export const listScripts    = () => api.get("/scripts").then(r => r.data);
export const addScript      = (s) => api.post("/scripts", s).then(r => r.data);
export const deleteScript   = (id) => api.delete(`/scripts/${id}`).then(r => r.data);

// ── Chat history ───────────────────────────────────────────
export const getHistory     = (sid) => api.get(`/chat/history/${sid}`).then(r => r.data);
export const clearHistory   = (sid) => api.delete(`/chat/history/${sid}`).then(r => r.data);

// ── Bridge (client-side direct calls to 127.0.0.1) ─────────
export async function bridgePing(baseUrl) {
  try {
    const r = await fetch(`${baseUrl}/health`, { method: "GET" });
    return { ok: r.ok, data: r.ok ? await r.json() : null };
  } catch (e) {
    return { ok: false, error: String(e) };
  }
}

export async function bridgeExecute(baseUrl, apiKey, shell, code) {
  try {
    const r = await fetch(`${baseUrl}/execute`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "X-Api-Key": apiKey },
      body: JSON.stringify({ shell, code }),
    });
    return await r.json();
  } catch (e) {
    return { ok: false, error: String(e) };
  }
}
