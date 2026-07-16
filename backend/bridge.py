"""PC Assistant — Local Bridge (run on YOUR Windows PC)
=======================================================
This tiny script lets the PC Assistant web app securely execute commands
on your own PC. It starts a local HTTP server at http://127.0.0.1:11500
that only accepts requests carrying the correct API key.

Usage:
    1. Install: pip install psutil pyautogui pyperclip Pillow (optional, for full features)
    2. Run:     python bridge.py
    3. In the web app -> Bridge tab, paste the printed API key.

Security: Bind is 127.0.0.1 only. Never expose this port to the internet.
"""
import os
import sys
import json
import secrets
import subprocess
import platform
from http.server import BaseHTTPRequestHandler, HTTPServer

PORT = 11500
API_KEY_FILE = os.path.join(os.path.dirname(os.path.abspath(__file__)), "bridge_key.txt")

# Load or generate API key
if os.path.exists(API_KEY_FILE):
    API_KEY = open(API_KEY_FILE).read().strip()
else:
    API_KEY = secrets.token_urlsafe(24)
    open(API_KEY_FILE, "w").write(API_KEY)

# Allowed shells
SHELLS = {
    "powershell": ["powershell", "-NoProfile", "-Command"],
    "cmd": None,     # handled with shell=True
    "python": [sys.executable, "-c"],
    "bash": ["bash", "-c"],
}


def run_cmd(shell: str, code: str, timeout: int = 60) -> dict:
    try:
        if shell == "cmd":
            proc = subprocess.run(code, shell=True, capture_output=True, text=True, timeout=timeout)
        elif shell in SHELLS:
            proc = subprocess.run(SHELLS[shell] + [code], capture_output=True, text=True, timeout=timeout)
        else:
            return {"ok": False, "error": f"Unknown shell '{shell}'"}
        return {
            "ok": proc.returncode == 0,
            "stdout": proc.stdout,
            "stderr": proc.stderr,
            "code": proc.returncode,
        }
    except subprocess.TimeoutExpired:
        return {"ok": False, "error": "Timeout"}
    except Exception as e:
        return {"ok": False, "error": str(e)}


def cors_headers(handler):
    handler.send_header("Access-Control-Allow-Origin", "*")
    handler.send_header("Access-Control-Allow-Methods", "POST, GET, OPTIONS")
    handler.send_header("Access-Control-Allow-Headers", "Content-Type, X-Api-Key")


class Handler(BaseHTTPRequestHandler):
    def _json(self, status, obj):
        body = json.dumps(obj).encode()
        self.send_response(status)
        self.send_header("Content-Type", "application/json")
        cors_headers(self)
        self.end_headers()
        self.wfile.write(body)

    def do_OPTIONS(self):
        self.send_response(204)
        cors_headers(self)
        self.end_headers()

    def do_GET(self):
        if self.path == "/health":
            return self._json(200, {
                "ok": True,
                "host": platform.node(),
                "os": f"{platform.system()} {platform.release()}",
                "version": "bridge-1.0",
            })
        return self._json(404, {"error": "Not found"})

    def do_POST(self):
        if self.headers.get("X-Api-Key", "").strip() != API_KEY:
            return self._json(401, {"error": "Unauthorized (bad or missing X-Api-Key)"})
        length = int(self.headers.get("Content-Length", "0"))
        try:
            payload = json.loads(self.rfile.read(length) or b"{}")
        except Exception:
            return self._json(400, {"error": "Invalid JSON"})

        if self.path == "/execute":
            shell = payload.get("shell", "cmd")
            code = payload.get("code", "")
            timeout = int(payload.get("timeout", 60))
            if not code:
                return self._json(400, {"error": "Missing 'code'"})
            return self._json(200, run_cmd(shell, code, timeout))

        if self.path == "/open":
            target = payload.get("target", "")
            try:
                if platform.system() == "Windows":
                    os.startfile(target)  # type: ignore[attr-defined]
                elif platform.system() == "Darwin":
                    subprocess.Popen(["open", target])
                else:
                    subprocess.Popen(["xdg-open", target])
                return self._json(200, {"ok": True, "opened": target})
            except Exception as e:
                return self._json(500, {"ok": False, "error": str(e)})

        return self._json(404, {"error": "Unknown endpoint"})

    def log_message(self, fmt, *args):
        sys.stderr.write("[bridge] " + (fmt % args) + "\n")


def main():
    print("=" * 60)
    print("  PC ASSISTANT — LOCAL BRIDGE")
    print("=" * 60)
    print(f"  Listening on http://127.0.0.1:{PORT}")
    print(f"  API KEY  :  {API_KEY}")
    print(f"  Key file :  {API_KEY_FILE}")
    print("=" * 60)
    print("  Paste the API KEY into the web app -> Bridge tab.")
    print("  Press Ctrl+C to stop.\n")
    HTTPServer(("127.0.0.1", PORT), Handler).serve_forever()


if __name__ == "__main__":
    try:
        main()
    except KeyboardInterrupt:
        print("\n[bridge] stopped.")
