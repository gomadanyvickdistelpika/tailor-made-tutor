"""Small server for Tailor-Made Tutor. Needs only Python 3.8 or newer.

  python serve.py            open the tutor on this computer
  python serve.py --share    also let phones and tablets on the same Wi-Fi use it

If Ollama is running on this computer, the tutor's AI helper can use it through this server.
Only two addresses are passed on (list the models, and chat), so nothing else in Ollama is opened up.
"""
import argparse
import http.server
import ipaddress
import json
import os
import socket
import urllib.error
import urllib.request
import webbrowser

ROOT = os.path.dirname(os.path.abspath(__file__))
OLLAMA = os.environ.get("TUTOR_AI", "http://127.0.0.1:11434").rstrip("/")
ALLOWED = {("GET", "/ai/v1/models"): "/v1/models", ("POST", "/ai/v1/chat/completions"): "/v1/chat/completions"}
MAX_BODY = 64 * 1024
TYPES = {".js": "text/javascript", ".mjs": "text/javascript", ".json": "application/json", ".webmanifest": "application/manifest+json", ".svg": "image/svg+xml", ".css": "text/css"}


class Handler(http.server.SimpleHTTPRequestHandler):
    # Windows can have wrong file types in its registry, so set them here.
    extensions_map = {**http.server.SimpleHTTPRequestHandler.extensions_map, **TYPES}

    def __init__(self, *args, **kw):
        super().__init__(*args, directory=ROOT, **kw)

    def end_headers(self):
        self.send_header("Cache-Control", "no-cache")
        self.send_header("X-Content-Type-Options", "nosniff")
        super().end_headers()

    def log_message(self, *args):
        pass  # no record of what a child does

    def do_GET(self):
        if self.path.startswith("/ai/"):
            return self.ai("GET")
        return super().do_GET()

    def send_head(self):
        # Used for GET and HEAD. Looks at the real file, so tricks in the address do not help.
        parts = os.path.relpath(self.translate_path(self.path), ROOT).split(os.sep)
        if any(p.startswith(".") and p != "." for p in parts):
            return self.send_error(404)
        return super().send_head()

    def list_directory(self, path):
        self.send_error(404)

    def do_POST(self):
        return self.ai("POST")

    def ai(self, method):
        target = ALLOWED.get((method, self.path))
        # Other websites must not be able to use the AI through this server. A web page elsewhere sends its own Origin,
        # and a trick site that points its name at this computer has a Host that is not a plain address.
        origin, host = self.headers.get("Origin"), self.headers.get("Host") or ""
        if not target or not plain_host(host) or (origin and origin.split("://", 1)[-1] != host):
            return self.send_error(404)
        body = None
        if method == "POST":
            try:
                size = int(self.headers.get("Content-Length") or 0)
            except ValueError:
                size = 0
            if not 0 < size <= MAX_BODY or "application/json" not in (self.headers.get("Content-Type") or ""):
                return self.reply(400, {"error": "bad request"})
            body = self.rfile.read(size)
        try:
            req = urllib.request.Request(OLLAMA + target, data=body, method=method, headers={"Content-Type": "application/json"})
            with urllib.request.urlopen(req, timeout=120) as r:
                return self.reply(r.status, r.read())
        except urllib.error.HTTPError as e:
            return self.reply(e.code, {"error": "the AI model refused the request"})
        except OSError:
            return self.reply(502, {"error": "Ollama is not running on this computer"})

    def reply(self, status, data):
        raw = data if isinstance(data, bytes) else json.dumps(data).encode()
        self.send_response(status)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(raw)))
        self.end_headers()
        self.wfile.write(raw)


def plain_host(host):
    name = host.rsplit(":", 1)[0]
    if name == "localhost":
        return True
    try:
        ipaddress.ip_address(name)
        return True
    except ValueError:
        return False


def wifi_address():
    s = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
    try:
        s.connect(("192.0.2.1", 9))  # nothing is sent; this only finds which network card is used
        return s.getsockname()[0]
    except OSError:
        return None
    finally:
        s.close()


def main():
    p = argparse.ArgumentParser(description="Run Tailor-Made Tutor on this computer.")
    p.add_argument("--share", action="store_true", help="let other devices on your Wi-Fi use it")
    p.add_argument("--port", type=int, default=8017)
    p.add_argument("--no-browser", action="store_true", help="do not open a browser window")
    a = p.parse_args()
    server = http.server.ThreadingHTTPServer(("0.0.0.0" if a.share else "127.0.0.1", a.port), Handler)
    here = f"http://localhost:{a.port}/"
    print(f"Tailor-Made Tutor is running: {here}")
    if a.share:
        ip = wifi_address()
        print(f"On a phone or tablet on the same Wi-Fi, open: http://{ip}:{a.port}/" if ip else "No Wi-Fi address found.")
        print("Use --share only on a network you trust, such as home.")
    print("Press Ctrl+C to stop.")
    if not a.no_browser:
        webbrowser.open(here)
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass


if __name__ == "__main__":
    main()
