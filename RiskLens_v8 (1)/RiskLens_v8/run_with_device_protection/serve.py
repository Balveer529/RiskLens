"""RiskLens v8 local server (127.0.0.1 only). Uses only Python's built-in modules.

It serves the app and a small read-only API for the Device Protection page.
The API needs a secret token that is created each time you start the program and placed in the page,
and it refuses requests with the wrong Host or Origin, so other websites cannot use it.
"""
import hmac, http.server, json, logging, logging.handlers, os, secrets, sys, threading, time, webbrowser
import devicecheck as dc

HERE = os.path.dirname(os.path.abspath(__file__))
PORT = int(os.environ.get("RISKLENS_PORT", "5000"))   # keep the same port: browser data is tied to it
TOKEN = secrets.token_urlsafe(24)
OK_HOSTS = {f"127.0.0.1:{PORT}", f"localhost:{PORT}"}
OK_ORIGINS = {f"http://{h}" for h in OK_HOSTS}
# The page may only talk to this server (and the optional breach lookup); nothing can be sent elsewhere.
CSP = ("default-src 'self'; script-src 'self' 'unsafe-inline' 'unsafe-eval'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; "
       "font-src 'self' data:; connect-src 'self' data: blob: https://haveibeenpwned.com; media-src 'self' blob: mediastream:; worker-src 'self' blob:; "
       "object-src 'none'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'")


def _logger():
    """Errors go to data/logs/risklens.log for troubleshooting; users only ever see short messages."""
    log = logging.getLogger("risklens")
    if not log.handlers:
        log.setLevel(logging.INFO)
        try:
            d = os.path.join(HERE, "data", "logs"); os.makedirs(d, exist_ok=True)
            h = logging.handlers.RotatingFileHandler(os.path.join(d, "risklens.log"), maxBytes=512_000, backupCount=3, encoding="utf-8")
        except OSError:
            h = logging.StreamHandler()
        h.setFormatter(logging.Formatter("%(asctime)s %(levelname)s %(message)s")); log.addHandler(h)
    return log


LOG = _logger()


class Handler(http.server.BaseHTTPRequestHandler):
    server_version = "RiskLens"
    sys_version = ""

    def log_message(self, fmt, *a):
        pass                                         # no console noise; problems are logged below

    def log_request(self, code="-", size="-"):
        try:
            if int(code) >= 400:
                LOG.warning("%s %s -> %s", self.command, self.path.split("?")[0][:120], code)
        except (TypeError, ValueError):
            pass

    def _send(self, code, body, ctype="application/json; charset=utf-8"):
        if not isinstance(body, bytes):
            body = json.dumps(body).encode()
        self.send_response(code)
        self.send_header("Content-Type", ctype)
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store")
        self.send_header("X-Content-Type-Options", "nosniff")
        self.send_header("Content-Security-Policy", CSP if ctype.startswith("text/html") else "frame-ancestors 'none'")
        self.send_header("Referrer-Policy", "no-referrer")
        self.end_headers()
        self.wfile.write(body)

    def _host_ok(self):
        if self.headers.get("Host") not in OK_HOSTS:
            self._send(403, {"error": "Request refused."})
            return False
        return True

    def _api_ok(self, post):
        if not self._host_ok():
            return False
        if not hmac.compare_digest(self.headers.get("X-RL-Token", ""), TOKEN):
            self._send(403, {"error": "Request refused."})
            return False
        if post:
            o = self.headers.get("Origin")
            if o is not None and o not in OK_ORIGINS:
                self._send(403, {"error": "Request refused."})
                return False
            if not self.headers.get("Content-Type", "").startswith("application/json"):
                self._send(415, {"error": "JSON only."})
                return False
        return True

    def do_GET(self):
        path = self.path.split("?")[0]
        if path in ("/", "/index.html"):
            if not self._host_ok():
                return
            with open(os.path.join(HERE, "index.html"), "rb") as f:
                page = f.read()
            page = page.replace(b"</head>", b'<meta name="rl-token" content="' + TOKEN.encode() + b'"></head>', 1)
            return self._send(200, page, "text/html; charset=utf-8")
        if path == "/favicon.ico":
            self.send_response(204); self.send_header("Cache-Control", "max-age=86400"); self.end_headers(); return
        if path == "/api/ping":
            if self._api_ok(False):
                self._send(200, {"ok": True, "windows": dc.IS_WIN})
            return
        if path == "/api/live/status":
            if self._api_ok(False):
                try:
                    since = int((self.path.split("since=") + ["0"])[1].split("&")[0])
                except ValueError:
                    since = 0
                self._send(200, dc.SENTINEL.status(since))
            return
        if path == "/api/defender/status":
            if self._api_ok(False):
                self._send(200, dc.defender_status())
            return
        self._send(404, {"error": "Not found."})

    def do_POST(self):
        path = self.path.split("?")[0]
        if not path.startswith("/api/") or not self._api_ok(True):
            if not path.startswith("/api/"):
                self._send(404, {"error": "Not found."})
            return
        try:
            n = int(self.headers.get("Content-Length", "0"))
            if n > 10000:
                return self._send(413, {"error": "Too large."})
            body = json.loads(self.rfile.read(n) or b"{}")
            if not isinstance(body, dict):
                raise ValueError
        except Exception:
            return self._send(400, {"error": "Bad request."})
        p = str(body.get("path", ""))[:500]
        try:
            if path == "/api/device/scan":
                r = dc.collect()
            elif path == "/api/defender/scan":
                r = dc.defender_start()
            elif path == "/api/files/scan":
                where = body.get("where", "custom")
                if where not in ("downloads", "desktop", "temp", "custom"):
                    raise ValueError
                r = dc.scan_files(dc.known_folder(where, p))
            elif path == "/api/fim/baseline":
                r = dc.fim_baseline(p)
            elif path == "/api/fim/check":
                r = dc.fim_check(p)
            elif path == "/api/fim/list":
                r = dc.fim_list()
            elif path == "/api/fim/delete":
                r = dc.fim_delete(p)
            elif path == "/api/live/start":
                if "auto" in body:
                    dc.live_auto(body.get("auto") is True)
                dc.SENTINEL.start(); r = dc.SENTINEL.status(10**9)
            elif path == "/api/live/stop":
                if "auto" in body:
                    dc.live_auto(body.get("auto") is True)
                dc.SENTINEL.stop(); r = dc.SENTINEL.status(10**9)
            elif path == "/api/live/auto":
                r = {"ok": True, "auto": dc.live_auto(body.get("auto") is True)}
            elif path == "/api/live/canary":
                act = body.get("action")
                if act not in ("place", "remove"):
                    raise ValueError
                r = dc.SENTINEL.canary(act, p)
            else:
                return self._send(404, {"error": "Not found."})
        except ValueError:
            return self._send(400, {"error": "Bad request."})
        except Exception:
            LOG.exception("API %s failed", path)
            return self._send(500, {"error": "Something went wrong running that check. Details were written to data/logs/risklens.log."})
        self._send(200, r)


class Server(http.server.ThreadingHTTPServer):
    allow_reuse_address = os.name != "nt"   # on Windows this would let another program share the port
    daemon_threads = True


if __name__ == "__main__":
    if sys.version_info < (3, 8):
        print("RiskLens needs Python 3.8 or newer. Install it from python.org, then run this again.")
        input("Press Enter to close..."); sys.exit(1)
    try:
        srv = Server(("127.0.0.1", PORT), Handler)
    except OSError:
        print(f"\nPort {PORT} is already in use. If RiskLens is already running, just open http://127.0.0.1:{PORT}")
        print("Otherwise close the other program, or set a different port (note: data is kept per port).")
        input("Press Enter to close...")
        sys.exit(1)
    if dc.live_auto():
        dc.SENTINEL.start()
        print("Live protection is running (turn it off on the Live Protection page).")
    url = f"http://127.0.0.1:{PORT}"
    print(f"RiskLens v8 is running at {url}  (press Ctrl+C to stop)")
    threading.Thread(target=lambda: (time.sleep(1.5), webbrowser.open(url)), daemon=True).start()
    LOG.info("RiskLens started on %s", url)
    try:
        srv.serve_forever()
    except KeyboardInterrupt:
        print("\nStopped.")
