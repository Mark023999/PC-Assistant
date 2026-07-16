import { useEffect, useState } from "react";
import { API, bridgePing, bridgeExecute } from "@/lib/api";
import { Radio, Download, Play, Copy, Terminal, ShieldCheck, ShieldOff } from "lucide-react";
import { toast } from "sonner";

const DEFAULT_URL = "http://127.0.0.1:11500";

export default function Bridge() {
  const [url, setUrl] = useState(() => localStorage.getItem("bridge-url") || DEFAULT_URL);
  const [key, setKey] = useState(() => localStorage.getItem("bridge-key") || "");
  const [status, setStatus] = useState({ ok: false, data: null, error: null });
  const [shell, setShell] = useState("powershell");
  const [code, setCode] = useState('Get-Process | Sort-Object CPU -Descending | Select-Object -First 5');
  const [result, setResult] = useState(null);
  const [running, setRunning] = useState(false);

  useEffect(() => { localStorage.setItem("bridge-url", url); }, [url]);
  useEffect(() => { localStorage.setItem("bridge-key", key); }, [key]);

  const check = async () => {
    const r = await bridgePing(url);
    setStatus(r);
    if (r.ok) toast.success("Bridge connected"); else toast.error("Bridge not reachable");
  };

  useEffect(() => {
    // Auto-check once
    bridgePing(url).then(setStatus);
    // Poll every 20s
    const t = setInterval(() => bridgePing(url).then(setStatus), 20000);
    return () => clearInterval(t);
  }, [url]);

  const run = async () => {
    if (!key.trim()) return toast.error("Paste your bridge API key first");
    if (!code.trim()) return toast.error("Enter a command");
    setRunning(true); setResult(null);
    try {
      const r = await bridgeExecute(url, key, shell, code);
      setResult(r);
      if (r.ok) toast.success("Executed"); else toast.error(r.error || "Failed");
    } catch (e) { toast.error(String(e)); }
    finally { setRunning(false); }
  };

  const downloadBridge = () => {
    const a = document.createElement("a");
    a.href = `${API}/bridge/download`;
    a.download = "bridge.py";
    a.click();
  };

  const copyKey = () => {
    navigator.clipboard.writeText(key).then(() => toast.success("Key copied"));
  };

  return (
    <div className="page-wrap">
      <div className="title-bar">
        <Radio size={14} className={status.ok ? "glow dot-live" : ""} style={{ color: status.ok ? "var(--primary)" : "var(--danger)" }} />
        <span className="glow">PC-ASSISTANT :: LIVE BRIDGE</span>
        <span style={{ flex: 1 }} />
        <span style={{ fontSize: 11, letterSpacing: "0.15em", color: status.ok ? "var(--primary)" : "var(--danger)" }}>
          {status.ok ? "CONNECTED" : "OFFLINE"}
        </span>
      </div>

      <div className="page-body" style={{ padding: 24, display: "grid", gridTemplateColumns: "minmax(0, 1fr) 380px", gap: 20 }}>
        {/* Left column: setup + execute */}
        <div>
          <div className="card" style={{ marginBottom: 16 }}>
            <div className="font-tech" style={{ color: "var(--accent)", letterSpacing: "0.16em", fontSize: 12, textTransform: "uppercase", marginBottom: 10 }}>
              &gt; 01 · Install &amp; run the bridge on your PC
            </div>
            <ol style={{ paddingLeft: 20, fontSize: 13, lineHeight: 1.9, color: "var(--text)" }}>
              <li>Download <code>bridge.py</code>:{" "}
                <button className="btn-term" style={{ padding: "1px 8px", fontSize: 10 }} onClick={downloadBridge} data-testid="download-bridge">
                  <Download size={11} style={{ marginRight: 4, display: "inline" }} /> bridge.py
                </button>
              </li>
              <li>Open PowerShell in the download folder and run: <code>python bridge.py</code></li>
              <li>Copy the printed <b>API KEY</b> and paste it below.</li>
            </ol>
          </div>

          <div className="card" style={{ marginBottom: 16 }}>
            <div className="font-tech" style={{ color: "var(--accent)", letterSpacing: "0.16em", fontSize: 12, textTransform: "uppercase", marginBottom: 10 }}>
              &gt; 02 · Connection
            </div>
            <label style={{ display: "block", fontSize: 11, color: "var(--muted-fg)", textTransform: "uppercase", letterSpacing: "0.14em", marginBottom: 4 }}>Bridge URL</label>
            <input className="input-flat" value={url} onChange={e => setUrl(e.target.value)} data-testid="bridge-url" style={{ marginBottom: 10 }} />
            <label style={{ display: "block", fontSize: 11, color: "var(--muted-fg)", textTransform: "uppercase", letterSpacing: "0.14em", marginBottom: 4 }}>API Key</label>
            <div style={{ display: "flex", gap: 6 }}>
              <input className="input-flat" placeholder="paste bridge_key.txt contents" value={key} onChange={e => setKey(e.target.value)} data-testid="bridge-key" />
              <button className="btn-term" onClick={copyKey} title="Copy key" data-testid="copy-key"><Copy size={12} /></button>
              <button className="btn-term" onClick={check} data-testid="test-bridge">Test</button>
            </div>
          </div>

          <div className="card">
            <div className="font-tech" style={{ color: "var(--accent)", letterSpacing: "0.16em", fontSize: 12, textTransform: "uppercase", marginBottom: 10 }}>
              &gt; 03 · Execute
            </div>
            <div style={{ display: "flex", gap: 8, marginBottom: 10 }}>
              <select className="input-flat" value={shell} onChange={e => setShell(e.target.value)} style={{ maxWidth: 160 }} data-testid="bridge-shell">
                <option value="powershell">powershell</option>
                <option value="cmd">cmd</option>
                <option value="python">python</option>
                <option value="bash">bash</option>
              </select>
              <button className="btn-term" onClick={run} disabled={!status.ok || running} data-testid="bridge-run">
                <Play size={12} style={{ marginRight: 4, display: "inline" }} /> {running ? "Running..." : "Run"}
              </button>
            </div>
            <textarea
              className="input-flat"
              rows={6}
              value={code}
              onChange={e => setCode(e.target.value)}
              placeholder="Enter shell code..."
              data-testid="bridge-code"
              style={{ fontFamily: "'JetBrains Mono', monospace" }}
            />
            {result && (
              <div style={{ marginTop: 10 }} data-testid="bridge-result">
                <div style={{ fontSize: 11, letterSpacing: "0.14em", textTransform: "uppercase", color: result.ok ? "var(--primary)" : "var(--danger)", marginBottom: 4 }}>
                  {result.ok ? "SUCCESS" : "ERROR"} · exit {result.code ?? "—"}
                </div>
                <pre>{result.stdout || result.stderr || result.error || "(no output)"}</pre>
              </div>
            )}
          </div>
        </div>

        {/* Right column: status */}
        <div>
          <div className="card">
            <div className="font-tech" style={{ color: "var(--accent)", letterSpacing: "0.16em", fontSize: 12, textTransform: "uppercase", marginBottom: 12 }}>
              &gt; Status
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 14 }}>
              {status.ok
                ? <ShieldCheck size={22} color="var(--primary)" className="glow dot-live" />
                : <ShieldOff size={22} color="var(--danger)" />}
              <div className="font-tech" style={{ fontSize: 18, color: status.ok ? "var(--primary)" : "var(--danger)", textTransform: "uppercase" }}>
                {status.ok ? "Bridge Online" : "Bridge Offline"}
              </div>
            </div>
            {status.ok && status.data && (
              <div style={{ fontSize: 12, color: "var(--muted-fg)", lineHeight: 1.9 }}>
                <div>HOST : <span style={{ color: "var(--text)" }}>{status.data.host}</span></div>
                <div>OS   : <span style={{ color: "var(--text)" }}>{status.data.os}</span></div>
                <div>VER  : <span style={{ color: "var(--text)" }}>{status.data.version}</span></div>
              </div>
            )}
            {!status.ok && (
              <div style={{ fontSize: 12, color: "var(--muted-fg)", lineHeight: 1.7 }}>
                Bridge not detected at <code>{url}</code>.
                <br /><br />
                Chrome may block <code>http://127.0.0.1</code> from HTTPS pages. If so, allow "Insecure content" for this site in the URL bar padlock &rarr; Site settings.
              </div>
            )}
          </div>

          <div className="card" style={{ marginTop: 16 }}>
            <div className="font-tech" style={{ color: "var(--accent)", letterSpacing: "0.16em", fontSize: 12, textTransform: "uppercase", marginBottom: 10 }}>
              <Terminal size={12} style={{ marginRight: 6, display: "inline" }} /> Quick Runs
            </div>
            {[
              ["List processes", "powershell", "Get-Process | Sort-Object CPU -Descending | Select-Object -First 10"],
              ["System info", "cmd", "systeminfo | findstr /C:\"OS Name\" /C:\"Total Physical\""],
              ["Wi-Fi profiles", "cmd", "netsh wlan show profiles"],
              ["Battery report", "cmd", "powercfg /batteryreport /output %USERPROFILE%\\Desktop\\battery.html"],
              ["Ping google", "cmd", "ping -n 4 google.com"],
            ].map(([label, sh, c], i) => (
              <button
                key={i}
                className="btn-term"
                style={{ display: "block", width: "100%", textAlign: "left", marginBottom: 6, padding: "6px 10px", fontSize: 11 }}
                onClick={() => { setShell(sh); setCode(c); }}
                data-testid={`quick-${i}`}
              >
                &gt; {label}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
