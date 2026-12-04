"""Chequeo automático del visor: capturas contra referencias, draw calls por vista y cero errores de consola.

Uso:
  python -I tools/check.py                     compara cada vista con tools/ref/<vista>.png
  python -I tools/check.py --update            regenera todas las referencias (tras un cambio visual intencional)
  python -I tools/check.py --only plan,hvac    solo esas vistas
  python -I tools/check.py --tol 2             % máximo de píxeles distintos (más de 16 niveles); por defecto 1
Compila el visor en tools/out/check/check.html y lo abre en Edge sin ventana, con WebGL por software
(SwiftShader: mismo resultado en cualquier PC). Las capturas nuevas y los mapas de diferencias quedan en tools/out/check/.
Requiere Microsoft Edge o Chrome (variable EDGE con la ruta si no lo encuentra), Pillow y tools/out/exp_data.json.
El presupuesto de draw calls de cada vista está en VIEWS: si un cambio lo supera a propósito, subilo ahí.
"""
import base64, functools, http.server, json, os, shutil, socket, struct, subprocess, sys, tempfile, threading, time, urllib.parse, urllib.request

TOOLS = os.path.dirname(os.path.abspath(__file__))
OUT = os.environ.get("CHECK_OUT") or os.path.join(TOOLS, "out", "check")   # CHECK_OUT: separate folder for parallel runs
REF = os.path.join(TOOLS, "ref")
W, H = 1280, 800
REF_SIZE = (640, 400)            # references are stored at half size to keep the repo light

DAY = {"pos": [-15.93, 14.6, 19.11], "target": [0, 0, 0], "navMode": "orbit", "hour": 15.5, "season": "equinox",
       "wallMode": "solid", "real": True, "hq": False, "roof": True, "tags": False, "roomTags": True, "night": False}
NIGHT = dict(DAY, hour=21.5, night=True)
# name: (query, hash, saved view or None for the default one, max draw calls in one frame)
VIEWS = {
    "plan":        ("", "", None, 750),
    "real_day":    ("", "", DAY, 2100),
    "real_night":  ("", "", NIGHT, 2700),
    "hq_night":    ("", "", dict(NIGHT, hq=True), 2800),
    "room_cocina": ("", "snap=room:cocina", None, 1100),
    "hvac":        ("", "snap=hvac", None, 1800),
    "elec":        ("", "snap=elec", None, 2400),
    "red":         ("", "snap=red", None, 2100),
    "agua":        ("", "snap=agua", None, 2000),
    "roof_open":   ("", "snap=roof:0", None, 1650),
    "solar":       ("", "snap=solar", None, 2300),
    "low_day":     ("q=low", "", DAY, 2100),
}

# Runs before the viewer's own scripts in every page: saved view from ?view=, draw-call counter.
PROBE = r"""(() => {
  const v = new URLSearchParams(location.search).get('view');
  try { v ? localStorage.setItem('casa-3d:view', atob(v)) : localStorage.removeItem('casa-3d:view'); } catch (e) {}
  const c = window.__casaCheck = { draws: 0 };
  for (const C of [WebGLRenderingContext, WebGL2RenderingContext])
    for (const fn of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced']) {
      const o = C.prototype[fn]; if (o) C.prototype[fn] = function (...a) { c.draws++; return o.apply(this, a); };
    }
})();"""
# One forced frame (resize -> render()); our rAF is queued after the viewer's, so it reads that frame's count.
COUNT_FRAME = ("new Promise(r => { const c = window.__casaCheck; c.draws = 0; dispatchEvent(new Event('resize'));"
               " requestAnimationFrame(() => r(c.draws)); })")


def fail(msg):
    print("ERROR:", msg)
    sys.exit(2)


class Browser:
    """Headless Edge/Chrome driven over the DevTools protocol (minimal WebSocket client, stdlib only)."""

    def __init__(self, exe):
        self.prof = tempfile.mkdtemp(prefix="casa3d-check-")
        self.proc = subprocess.Popen([exe, "--headless=new", "--hide-scrollbars", "--enable-unsafe-swiftshader", "--use-angle=swiftshader",
                                      "--no-first-run", "--disable-extensions", "--remote-debugging-port=0", "--user-data-dir=" + self.prof,
                                      "--window-size=%d,%d" % (W, H), "about:blank"], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        port_file = os.path.join(self.prof, "DevToolsActivePort")
        for _ in range(100):
            if os.path.isfile(port_file) and open(port_file).read().strip():
                break
            time.sleep(0.2)
        else:
            self.close(); fail("el navegador no abrió el puerto de DevTools")
        port = open(port_file).read().split()[0]
        pages = json.load(urllib.request.urlopen("http://127.0.0.1:%s/json/list" % port))
        u = urllib.parse.urlsplit(next(p for p in pages if p["type"] == "page")["webSocketDebuggerUrl"])
        self.sock = socket.create_connection((u.hostname, u.port))
        self.f = self.sock.makefile("rb")
        self.sock.sendall(("GET %s HTTP/1.1\r\nHost: %s\r\nUpgrade: websocket\r\nConnection: Upgrade\r\n"
                           "Sec-WebSocket-Key: %s\r\nSec-WebSocket-Version: 13\r\n\r\n"
                           % (u.path, u.netloc, base64.b64encode(os.urandom(16)).decode())).encode())
        if b" 101 " not in self.f.readline():
            fail("DevTools rechazó la conexión")
        while self.f.readline() not in (b"\r\n", b""):
            pass
        self.id, self.events = 0, []
        for m in ("Page.enable", "Runtime.enable", "Log.enable"):
            self.call(m)
        self.call("Emulation.setDeviceMetricsOverride", width=W, height=H, deviceScaleFactor=1, mobile=False)
        self.call("Page.addScriptToEvaluateOnNewDocument", source=PROBE)

    def _recv(self):
        msg = b""
        while True:
            b0, b1 = self.f.read(2)
            n = b1 & 127
            if n == 126:
                n = struct.unpack(">H", self.f.read(2))[0]
            elif n == 127:
                n = struct.unpack(">Q", self.f.read(8))[0]
            msg += self.f.read(n)                       # server frames are never masked
            if b0 & 15 == 8:
                raise ConnectionError("el navegador cerró la conexión")
            if b0 & 128:
                return json.loads(msg)

    def call(self, method, **params):
        self.id += 1
        data = json.dumps({"id": self.id, "method": method, "params": params}).encode()
        n, mask = len(data), os.urandom(4)
        head = bytes([0x81, 0x80 | n]) if n < 126 else bytes([0x81, 0xFE]) + struct.pack(">H", n) if n < 65536 else bytes([0x81, 0xFF]) + struct.pack(">Q", n)
        self.sock.sendall(head + mask + bytes(b ^ mask[i & 3] for i, b in enumerate(data)))
        while True:
            m = self._recv()
            if m.get("id") == self.id:
                if "error" in m:
                    raise RuntimeError("%s: %s" % (method, m["error"]))
                return m["result"]
            self.events.append(m)

    def eval(self, expr):
        r = self.call("Runtime.evaluate", expression=expr, awaitPromise=True, returnByValue=True)
        return None if "exceptionDetails" in r else r["result"].get("value")

    def errors(self):
        out = []
        for m in self.events:
            p = m.get("params", {})
            if m.get("method") == "Runtime.exceptionThrown":
                d = p["exceptionDetails"]
                out.append((d.get("exception") or {}).get("description") or d.get("text"))
            elif m.get("method") == "Runtime.consoleAPICalled" and p["type"] in ("error", "assert"):
                out.append(" ".join(str(a.get("value", a.get("description", ""))) for a in p["args"]))
            elif m.get("method") == "Log.entryAdded" and p["entry"]["level"] == "error":
                out.append(p["entry"]["text"] + " " + p["entry"].get("url", ""))
        self.events = []
        return [e[:300] for e in out]

    def wait(self, expr, timeout):
        end = time.time() + timeout
        while time.time() < end:
            if self.eval(expr):
                return True
            time.sleep(0.25)
        return False

    def stable_png(self, tries=12):
        """Shoots until two captures 0.5 s apart agree (fades done, no headless tiling glitch); animated views keep the last."""
        prev = None
        for _ in range(tries):
            data = self.call("Page.captureScreenshot", format="png")["data"]
            if data == prev:
                break
            prev = data
            time.sleep(0.5)
        return base64.b64decode(prev), data == prev

    def close(self):
        self.proc.kill()
        self.proc.wait()
        shutil.rmtree(self.prof, ignore_errors=True)


def find_browser():
    cands = [os.environ.get("EDGE", "")] + [os.path.join(os.environ.get(k, ""), p) for k in ("ProgramFiles(x86)", "ProgramFiles", "LocalAppData")
                                            for p in ("Microsoft/Edge/Application/msedge.exe", "Google/Chrome/Application/chrome.exe")]
    cands += [shutil.which(n) or "" for n in ("msedge", "microsoft-edge", "google-chrome", "chromium")]
    return next((c for c in cands if c and os.path.isfile(c)), None) or fail("no encontré Edge/Chrome: definí la variable EDGE con la ruta del ejecutable")


def build():
    data = os.path.join(TOOLS, "out", "exp_data.json")
    if not os.path.isfile(data):
        fail("falta tools/out/exp_data.json (generalo con model.py + entorno.py, como para build.py)")
    page = os.path.join(OUT, "check.html")
    subprocess.run([sys.executable, "-I", os.path.join(TOOLS, "build.py"), data,
                    os.path.join(TOOLS, "lib", "three.bundle.js"), page],
                   check=True, stdout=subprocess.DEVNULL)
    # Serve over http like GitHub Pages: textures/ and render-*.jpg are fetched relative to the page, and file:// blocks fetch.
    root = os.path.dirname(TOOLS)

    class Handler(http.server.SimpleHTTPRequestHandler):
        def translate_path(self, path):
            return page if urllib.parse.urlsplit(path).path == "/check.html" else super().translate_path(path)

        def log_message(self, *args):
            pass

    class Server(http.server.ThreadingHTTPServer):
        def handle_error(self, request, client_address):   # the browser drops keep-alive sockets on exit: not a failure
            pass

    srv = Server(("127.0.0.1", 0), functools.partial(Handler, directory=root))
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    return "http://127.0.0.1:%d/check.html" % srv.server_address[1]


def run_view(b, base_url, run, query, hash_, view):
    params = [p for p in (query, "run=%d" % run) if p]
    if view:
        params.append("view=" + urllib.parse.quote(base64.b64encode(json.dumps(view).encode()).decode(), safe=""))
    b.call("Page.navigate", url=base_url + "?" + "&".join(params) + ("#" + hash_ if hash_ else ""))
    problems = []
    ready = ("document.readyState === 'complete' && new URLSearchParams(location.search).get('run') === '%d'"
             " && document.getElementById('loadingOverlay').hidden" % run)
    if not b.wait(ready, 240):
        problems.append("la vista no terminó de cargar en 4 minutos")
    time.sleep(1.5)                                     # a mode switch (HD) may start a moment after load
    b.wait(ready, 240)
    png, still = b.stable_png()
    draws = b.eval(COUNT_FRAME)
    return png, still, draws, problems + ["error de consola: " + e for e in b.errors()]


def main(argv):
    sys.stdout.reconfigure(encoding="utf-8")          # Spanish text also when the output is piped (Git Bash, logs)
    if "-h" in argv or "--help" in argv:
        print(__doc__)
        return 0
    try:
        from PIL import Image, ImageChops
    except ImportError:
        fail("falta Pillow: pip install pillow")
    update = "--update" in argv
    tol = float(argv[argv.index("--tol") + 1]) if "--tol" in argv else 1.0
    only = argv[argv.index("--only") + 1].split(",") if "--only" in argv else list(VIEWS)
    unknown = [n for n in only if n not in VIEWS]
    if unknown:
        fail("vistas desconocidas: %s (disponibles: %s)" % (", ".join(unknown), ", ".join(VIEWS)))
    os.makedirs(OUT, exist_ok=True)
    os.makedirs(REF, exist_ok=True)
    base_url, b = build(), Browser(find_browser())
    bad = 0
    try:
        for run, name in enumerate(only, 1):
            query, hash_, view, budget = VIEWS[name]
            png, still, draws, problems = run_view(b, base_url, run, query, hash_, view)
            shot = os.path.join(OUT, name + ".png")
            open(shot, "wb").write(png)
            if not draws:
                problems.append("no se dibujó ningún cuadro")
            elif draws > budget:
                problems.append("draw calls %d > presupuesto %d" % (draws, budget))
            img = Image.open(shot).convert("RGB").resize(REF_SIZE, Image.BOX)
            ref = os.path.join(REF, name + ".png")
            if update:
                img.save(ref, optimize=True)
                verdict = "referencia actualizada"
            elif not os.path.isfile(ref):
                problems.append("no hay referencia (correr con --update)")
                verdict = "sin referencia"
            else:
                diff = ImageChops.difference(Image.open(ref).convert("RGB"), img).convert("L")
                pct = sum(diff.histogram()[17:]) * 100.0 / (REF_SIZE[0] * REF_SIZE[1])
                verdict = "difiere %.2f%% de los píxeles" % pct
                if pct > tol:
                    problems.append("la captura difiere %.2f%% > tolerancia %.2f%% (ver %s-diff.png)" % (pct, tol, name))
                    diff.point(lambda x: min(255, x * 4)).save(os.path.join(OUT, name + "-diff.png"))
            print("%-5s %-12s draw calls %5s/%-5d %s%s" % ("OK" if not problems else "FALLA", name, draws, budget, verdict,
                                                          "" if still else " (vista animada)"))
            for p in problems:
                print("        -", p)
            bad += bool(problems)
    finally:
        b.close()
    print("\n%d de %d vistas con problemas" % (bad, len(only)) if bad else "\nTodo OK (%d vistas)" % len(only))
    return 1 if bad else 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
