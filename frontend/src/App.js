import { BrowserRouter, Routes, Route } from "react-router-dom";
import { Toaster } from "sonner";
import Sidebar from "@/components/Sidebar";
import Chat from "@/pages/Chat";
import Library from "@/pages/Library";
import Contacts from "@/pages/Contacts";
import Vault from "@/pages/Vault";
import Bridge from "@/pages/Bridge";
import "@/App.css";

export default function App() {
  return (
    <BrowserRouter>
      <div className="scanlines grain" style={{ position: "fixed", inset: 0, pointerEvents: "none", zIndex: 9997 }} />
      <div className="app-shell">
        <Sidebar />
        <main style={{ minWidth: 0, background: "var(--bg)" }}>
          <Routes>
            <Route path="/" element={<Chat />} />
            <Route path="/library" element={<Library />} />
            <Route path="/contacts" element={<Contacts />} />
            <Route path="/vault" element={<Vault />} />
            <Route path="/bridge" element={<Bridge />} />
          </Routes>
        </main>
      </div>
      <Toaster
        theme="dark"
        toastOptions={{
          style: {
            background: "#050505",
            color: "#E0F8E8",
            border: "1px solid #00FF41",
            borderRadius: 0,
            fontFamily: "'JetBrains Mono', monospace",
          }
        }}
      />
    </BrowserRouter>
  );
}
