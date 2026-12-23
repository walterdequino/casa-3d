"""Chequeo automático del visor: capturas contra referencias, draw calls por vista, resumen numérico y cero errores de consola.

Uso:
  python -I tools/check.py                     compara cada vista con tools/ref/<vista>.png
  python -I tools/check.py --update            regenera todas las referencias (tras un cambio visual intencional)
  python -I tools/check.py --only plan,hvac    solo esas vistas
  python -I tools/check.py --tol 2             % máximo de píxeles distintos (más de 16 niveles); por defecto 1
  python -I tools/check.py --servicio <ruta>   revisa esa página de venta (por defecto servicio.html del sitio)
Compila el visor en tools/out/check/check.html y lo abre en Edge sin ventana, con WebGL por software
(SwiftShader: mismo resultado en cualquier PC). Las capturas nuevas y los mapas de diferencias quedan en tools/out/check/.
La vista demo_day abre la demo anónima (la compila tools/demo.py en la carpeta de salida) y mobile emula un celular de 390×844
(viewport móvil y pantalla táctil: el visor elige la calidad y los gestos del celular).
Si la página expone window.__casaSummary(), la vista plan además compara sus números con tools/ref/summary.json
(SUMMARY_TOL: diferencia relativa admitida) y deja los medidos en tools/out/check/summary.json; --update reescribe la referencia.
Variables: CHECK_OUT (otra carpeta de salida, para correr dos chequeos a la vez) y CHECK_REF (otra carpeta de referencias).
Requiere Microsoft Edge o Chrome (variable EDGE con la ruta si no lo encuentra), Pillow y tools/out/exp_data.json.
Antes de las vistas revisa que cada panel de shell.html tenga su aviso propio y diga con qué se calcula (check_avisos), la
página de venta (check_servicio): textos prohibidos, marcas, precios, contacto, cantidades propias de la casa, tres planes, que
venda cada botón del visor (PARITY), vistas compartidas que abran una capa, enlaces rotos (con mayúsculas exactas) y canonical,
og:url, og:image y twitter:image con la dirección completa del sitio; y el resto del sitio (check_site): 404.html y el ícono
en cada página.
Cada vista informa además los segundos hasta quedar lista (solo informativo: depende de la PC y no hace fallar).
El presupuesto de draw calls de cada vista está en VIEWS: si un cambio lo supera a propósito, subilo ahí.
"""
import base64, functools, http.server, json, os, re, shutil, socket, struct, subprocess, sys, tempfile, threading, time, urllib.parse, urllib.request

TOOLS = os.path.dirname(os.path.abspath(__file__))
# the public demo site (sibling clone of its own repo): where servicio.html lives
SITE = os.environ.get("CASA3D_SITE") or os.path.join(os.path.dirname(os.path.dirname(TOOLS)), "casa-3d-demo")
OUT = os.environ.get("CHECK_OUT") or os.path.join(TOOLS, "out", "check")   # CHECK_OUT: separate folder for parallel runs
REF = os.environ.get("CHECK_REF") or os.path.join(TOOLS, "ref")
W, H = 1280, 800                 # references are stored at half size to keep the repo light
SUMMARY_TOL = 0.01               # numbers of __casaSummary(): relative difference allowed against ref/summary.json
SOFT_GL = ("--use-angle=swiftshader",)   # software WebGL: pixel-stable references on any PC

DAY = {"pos": [-15.93, 14.6, 19.11], "target": [0, 0, 0], "navMode": "orbit", "hour": 15.5, "season": "equinox",
       "wallMode": "solid", "real": True, "hq": False, "roof": True, "tags": False, "roomTags": True, "night": False}
NIGHT = dict(DAY, hour=21.5, night=True)
# name: (query, hash, saved view or None for the default one, max draw calls in one frame[, extras])
# extras: {"page": "demo"} checks the anonymous demo build, {"size": (w, h)} a phone-sized viewport
VIEWS = {
    "plan":        ("", "", None, 80),
    "real_day":    ("", "", DAY, 1000),
    "real_night":  ("", "", NIGHT, 1200),
    "hq_night":    ("", "", dict(NIGHT, hq=True), 1200),
    "room_cocina": ("", "snap=room:cocina", None, 520),
    "hvac":        ("", "snap=hvac", None, 800),
    "elec":        ("", "snap=elec", None, 1350),
    "red":         ("", "snap=red", None, 950),
    "agua":        ("", "snap=agua", None, 850),
    "roof_open":   ("", "snap=roof:0", None, 700),
    "solar":       ("", "snap=solar", None, 850),
    "seg":         ("", "snap=seg", None, 850),
    "low_day":     ("q=low", "", DAY, 1000),
    "demo_day":    ("", "", DAY, 950, {"page": "demo"}),
    "mobile":      ("", "", DAY, 780, {"size": (390, 844)}),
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

    def __init__(self, exe, w=W, h=H, flags=SOFT_GL, probe=PROBE):
        self.prof = tempfile.mkdtemp(prefix="casa3d-check-")
        self.proc = subprocess.Popen([exe, "--headless=new", "--hide-scrollbars", "--enable-unsafe-swiftshader", *flags,
                                      "--no-first-run", "--disable-extensions", "--remote-debugging-port=0", "--user-data-dir=" + self.prof,
                                      "--window-size=%d,%d" % (w, h), "about:blank"], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL,
                                     # software WebGL takes every core: the rest of the PC goes first
                                     creationflags=getattr(subprocess, "BELOW_NORMAL_PRIORITY_CLASS", 0))
        try:
            port_file = os.path.join(self.prof, "DevToolsActivePort")
            for _ in range(100):
                if os.path.isfile(port_file) and open(port_file).read().strip():
                    break
                time.sleep(0.2)
            else:
                fail("el navegador no abrió el puerto de DevTools")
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
            self.size(w, h)
            if probe:
                self.call("Page.addScriptToEvaluateOnNewDocument", source=probe)
        except BaseException:                           # any failure (fail() included) closes the browser: no orphan Edge
            self.close()
            raise

    def size(self, w, h, mobile=False):
        """mobile: a phone (mobile viewport and touch only), so the viewer picks the phone's quality and touch UI."""
        self.call("Emulation.setDeviceMetricsOverride", width=w, height=h, deviceScaleFactor=1, mobile=mobile)
        self.call("Emulation.setTouchEmulationEnabled", enabled=mobile, **({"maxTouchPoints": 5} if mobile else {}))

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
        for _ in range(25):                       # its helper processes let go of their files a moment later
            shutil.rmtree(self.prof, ignore_errors=True)
            if not os.path.isdir(self.prof):
                break
            time.sleep(0.2)


def find_browser():
    cands = [os.environ.get("EDGE", "")] + [os.path.join(os.environ.get(k, ""), p) for k in ("ProgramFiles(x86)", "ProgramFiles", "LocalAppData")
                                            for p in ("Microsoft/Edge/Application/msedge.exe", "Google/Chrome/Application/chrome.exe")]
    cands += [shutil.which(n) or "" for n in ("msedge", "microsoft-edge", "google-chrome", "chromium")]
    return next((c for c in cands if c and os.path.isfile(c)), None) or fail("no encontré Edge/Chrome: definí la variable EDGE con la ruta del ejecutable")


def serve(pages):
    """Repo root over http like GitHub Pages (textures/ and renders/ are fetched relative to the page; file:// blocks fetch),
    plus pages = {"/name.html": file built anywhere} and the site's icon, which the demo asks for. Returns the base URL."""
    pages = {"/promo/favicon.png": os.path.join(SITE, "promo", "favicon.png"), **pages}

    class Handler(http.server.SimpleHTTPRequestHandler):
        def translate_path(self, path):
            return pages.get(urllib.parse.urlsplit(path).path) or super().translate_path(path)

        def log_message(self, *args):
            pass

    class Server(http.server.ThreadingHTTPServer):
        def handle_error(self, request, client_address):   # the browser drops keep-alive sockets on exit: not a failure
            pass

    srv = Server(("127.0.0.1", 0), functools.partial(Handler, directory=os.path.dirname(TOOLS)))
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    return "http://127.0.0.1:%d" % srv.server_address[1]


def build(demo):
    """check.html (and check-demo.html when a demo view was asked for) in OUT; returns {page name: URL}."""
    data, three = os.path.join(TOOLS, "out", "exp_data.json"), os.path.join(TOOLS, "lib", "three.bundle.js")
    if not os.path.isfile(data):
        fail("falta tools/out/exp_data.json (generalo con model.py + entorno.py, como para build.py)")
    pages = {"/check.html": os.path.join(OUT, "check.html")}
    subprocess.run([sys.executable, "-I", os.path.join(TOOLS, "build.py"), data, three, pages["/check.html"]], check=True, stdout=subprocess.DEVNULL)
    if demo:
        pages["/check-demo.html"] = os.path.join(OUT, "check-demo.html")
        subprocess.run([sys.executable, "-I", os.path.join(TOOLS, "demo.py"), data, three, pages["/check-demo.html"]], check=True, stdout=subprocess.DEVNULL)
    base = serve(pages)
    return {"": base + "/check.html", "demo": base + "/check-demo.html"}


def flat(o, pre=""):
    """Nested summary -> {"a.b.0": leaf}."""
    items = o.items() if isinstance(o, dict) else enumerate(o) if isinstance(o, list) else None
    if items is None:
        return {pre[:-1]: o}
    return {k: v for key, val in items for k, v in flat(val, "%s%s." % (pre, key)).items()}


def summary_diff(ref, got, tol=SUMMARY_TOL):
    """Problems between two flattened summaries: numbers within the relative tolerance, anything else equal."""
    num = lambda v: isinstance(v, (int, float)) and not isinstance(v, bool)
    out = []
    for k in sorted(set(ref) | set(got)):
        a, b = ref.get(k), got.get(k)
        if k not in ref or k not in got:
            out.append("resumen: %s %s" % (k, "es nuevo (correr con --update)" if k not in ref else "ya no está"))
        elif (abs(a - b) > tol * max(abs(a), abs(b)) if num(a) and num(b) else a != b):
            out.append("resumen: %s era %r y ahora da %r" % (k, a, b))
    return out


def check_summary(b, update):
    """Numbers the page exposes (window.__casaSummary()) against ref/summary.json; no problems when it does not expose any."""
    got = b.eval("typeof window.__casaSummary === 'function' ? Promise.resolve(window.__casaSummary()).then(s => JSON.stringify(s)) : null")
    if not got:
        return []
    got, ref = flat(json.loads(got)), os.path.join(REF, "summary.json")
    for path in [os.path.join(OUT, "summary.json")] + [ref] * update:
        with open(path, "w", encoding="utf-8", newline="\n") as f:
            json.dump(got, f, ensure_ascii=False, indent=1, sort_keys=True)
    if not os.path.isfile(ref):
        return ["resumen: no hay referencia tools/ref/summary.json (correr con --update)"]
    return summary_diff(json.load(open(ref, encoding="utf-8")), got)


# The sales page names capabilities only: a figure with a technical unit would be a number of the example house.
# Case-insensitive, except the one-letter units ("de 1 a 3" is no current, "900w" in a srcset no power).
HOUSE_QTY = (r"\d[\d.,]*\s?(?:kWh|kWp|kW|kVA|kcal|(?-i:W|A|V|L)|HP|m²|m2|m³|m3|mm²|°C|dBm|Mbps|Gbps|frigor[ií]as|litros|bocas|"
             r"circuitos|paneles|tomas|ambientes|dormitorios|c[aá]maras)(?!\w)")
PRICE = r"(?:\$|U\$S|\bUSD|\bARS)\s?\d"
# Third-party brands the page must not name (phones, browsers, design software, headsets, social networks); the demo's
# FORBIDDEN list (equipment, suppliers, the town) is checked too
BRANDS = [r"\biphone", r"\bipad", r"\bapple\b", r"\bandroid", r"\bsamsung", r"\bxiaomi", r"\bmotorola", r"\bhuawei", r"\bgoogle",
          r"\bchrome\b", r"\bsafari\b", r"\bfirefox", r"\bmicrosoft", r"\bwindows\b", r"\bsketch ?up", r"\bautocad", r"\brevit\b",
          r"\barchicad", r"\blumion", r"\benscape", r"\bv-?ray\b", r"\btwinmotion", r"\bblender\b", r"\bunreal\b", r"\bmeta quest",
          r"\boculus", r"\bquest ?\d", r"\bvision pro\b", r"\bpico ?\d", r"\bhtc\b", r"\bwhatsapp", r"\binstagram", r"\btiktok",
          r"\bfacebook", r"\byoutube", r"\bmercado ?(?:libre|pago)"]
NOT_COPY = r'rel="apple-touch-icon"|name="twitter:\w+"'   # brand words that are HTML, not copy
# Contact: no e-mail, phone or messaging link; the one way out is the service's own page
CONTACT, CONTACT_OK = r"[\w.+-]+@[\w-]+\.\w|\b(?:mailto|tel|sms):|wa\.me|\+?\d[\d\s().-]{8,}\d", "https://dot-w.github.io/presentation/"
SITE_URL = "https://dot-w.github.io/casa-3d-demo/"   # the page's own site (canonical, og:url, preview image): not external, its files must exist
LOCAL_FILE = r"[\w./-]+\.(?:html|webp|jpe?g|png|mp4)"
# Parity: each layer, mode or tool button of the viewer and the phrase that sells it on the page (visible text, any case).
# A new button fails the check until it gets its entry here and its line on the page.
PARITY = {
    "btnRenders": "imágenes realistas", "btnHvacSim": "aires acondicionados", "btnElecPlan": "plano eléctrico",
    "btnRedPlan": "red y wi-fi", "btnAguaPlan": "sanitaria", "btnSolar": "energía solar", "btnSegPlan": "seguridad",
    "btnPared": "pared por pared", "btnAsk": "preguntale a la casa",
    "btnRecs": "recomendaciones", "btnFpQuick": "primera persona", "btnMeasure": "medidas punto a punto",
    "plan": "modos plano", "real": "plano, 3d y realista", "hq": "realista (texturas fotográficas", "btnNightQuick": "modo noche",
    "btnTour": "recorrido automático", "btnXr": "realidad virtual", "btnSunDay": "un día de sol",
    "btnDoorsAll": "puertas que abren", "btnLite": "calidad gráfica automática",
}


def viewer_buttons():
    """Ids of the viewer's layer, mode and tool buttons: the dock's (shell.html, and the ones a module appends to it), the
    view modes (data-vmode) and the menu's extra modes (class st-lite)."""
    src = os.path.join(TOOLS, "src")
    shell = open(os.path.join(src, "shell.html"), encoding="utf-8").read()
    ids = re.findall(r'<button id="(\w+)"', re.search(r'(?s)<nav id="actionDock".*?</nav>', shell).group(0))
    ids += re.findall(r'data-vmode="(\w+)"', shell) + re.findall(r'<button id="(\w+)" class="st-lite"', shell)
    for f in sorted(os.listdir(os.path.join(src, "js"))):
        js = open(os.path.join(src, "js", f), encoding="utf-8").read()
        if "$('actionDock').append" in js:
            ids += re.findall(r"\.id = '(btn\w+)'", js)
    return ids


def exists_exact(root, rel):
    """rel is a file under root with this exact case: GitHub Pages tells case apart, os.path.isfile on Windows does not."""
    for part in rel.split("/"):
        if not os.path.isdir(root) or part not in os.listdir(root):
            return False
        root = os.path.join(root, part)
    return os.path.isfile(root)


def check_avisos():
    """Every panel of shell.html (<aside id="...Hud">, or any with data-aviso) carries its own caveat (replicar/reglas.md §3)
    and says what it is calculated with (data-calc)."""
    shell = open(os.path.join(TOOLS, "src", "shell.html"), encoding="utf-8").read()
    out = []
    for tag in re.findall(r"<aside\b[^>]*>", shell):
        hud, aviso = re.search(r'\bid="(\w+)"', tag), re.search(r'\bdata-aviso="([^"]*)"', tag)
        if (aviso or hud and hud.group(1).endswith("Hud")) and not (aviso and aviso.group(1).strip()):
            out.append("shell.html: el panel %s no tiene su aviso propio (data-aviso)" % (hud.group(1) if hud else tag[:40]))
        if hud and hud.group(1).endswith("Hud") and not re.search(r'\bdata-calc="[^"]*\w', tag):
            out.append("shell.html: el panel %s no dice con qué se calcula (data-calc)" % hud.group(1))
    return out


def check_site():
    """The site's own pages: a 404.html, and the icon (promo/favicon.png) on every page."""
    pages = sorted(f for f in os.listdir(SITE) if f.endswith(".html"))
    out = [] if "404.html" in pages else ["falta 404.html"]
    return out + ["%s: le falta el ícono promo/favicon.png" % f for f in pages
                  if not re.search(r'rel="icon"[^>]*href="[^"]*promo/favicon\.png"', open(os.path.join(SITE, f), encoding="utf-8").read())]


def check_servicio(path=os.path.join(SITE, "servicio.html")):
    """Problems of the hand-written sales page: the demo's FORBIDDEN strings, third-party brands, prices, contact data,
    house-specific quantities, a plan count other than three, viewer buttons it does not sell (PARITY), shared views
    (demo.html?view=) that do not decode to a layer, and links, images or anchors that point nowhere (file names with their
    exact case). Everything on the page without its <style> and its HTML comments."""
    sys.path.insert(0, TOOLS)                           # -I leaves the script's folder out of sys.path
    from demo import FORBIDDEN
    name, root = os.path.basename(path), os.path.dirname(os.path.abspath(path))
    html = re.sub(r"(?s)<style>.*?</style>|<!--.*?-->", "", open(path, encoding="utf-8").read())   # CSS sizes are not quantities
    views = re.findall(r'href="demo\.html\?view=([^"#&]+)', html)
    body = re.sub(r"\?view=[^\"#&]+", "?view=", html)  # a base64 view may spell anything
    text = re.sub(NOT_COPY, "", body)
    copy = re.sub(r"\s+", " ", re.sub(r"<[^>]+>", " ", body)).lower()   # the visible text
    out = ["texto prohibido %r" % m.group(0) for p in FORBIDDEN for m in re.finditer(p, text, re.I)]
    out += ["marca de terceros %r" % m.group(0) for p in BRANDS for m in re.finditer(p, text, re.I)]
    out += ["precio %r" % m.group(0) for m in re.finditer(PRICE, text, re.I)]
    out += ["cantidad propia de la casa %r" % m.group(0) for m in re.finditer(HOUSE_QTY, body, re.I)]
    out += ["dato de contacto %r" % m.group(0) for m in re.finditer(CONTACT, copy + " " + " ".join(re.findall(r'\bhref="([^"]+)"', body)), re.I)]
    out += ["enlace externo %s (el contacto es %s)" % (u, CONTACT_OK) for u in re.findall(r'\bhref="((?:https?:)?//[^"]+)"', body)
            if u != CONTACT_OK and not u.startswith(SITE_URL)]
    # A link preview needs these whole (WhatsApp does not resolve relative paths)
    meta = dict(re.findall(r'\b(?:property|name|rel)="(canonical|og:url|og:image|twitter:image)"[^>]*\b(?:content|href)="([^"]*)"', html))
    out += ["%s tiene que ser una dirección completa del sitio (%s...), no %r" % (k, SITE_URL, meta.get(k))
            for k in ("canonical", "og:url", "og:image", "twitter:image") if not meta.get(k, "").startswith(SITE_URL)]
    plans = len(re.findall(r'\bclass="plan(?:\s[^"]*)?"', body))
    out += ["hay %d planes y tienen que ser 3" % plans] if plans != 3 else []
    out += ["no vende el botón %s del visor (agregalo a PARITY de check.py)" % b for b in viewer_buttons() if b not in PARITY]
    out += ["falta la frase %r (botón %s del visor)" % (p, b) for b, p in PARITY.items() if p not in copy]
    js = open(os.path.join(TOOLS, "src", "js", "30-persistence-ui.js"), encoding="utf-8").read()
    layers = re.findall(r"(\w+): '", re.search(r"LAYER_BTNS = \{([^}]*)\}", js).group(1))
    point = lambda v: isinstance(v, list) and len(v) == 3 and all(isinstance(c, (int, float)) for c in v)
    for v in views:
        try:
            s = json.loads(base64.b64decode(urllib.parse.unquote(v), validate=True))
        except ValueError:
            out.append("una vista compartida (demo.html?view=) no se puede leer")
            continue
        if not (isinstance(s, dict) and s.get("layer") in layers and point(s.get("pos")) and point(s.get("target"))):
            out.append("una vista compartida (demo.html?view=) no abre ninguna capa: %r" % (s.get("layer") if isinstance(s, dict) else s))
    refs = re.findall(r'\b(?:href|src|poster|content)="(%s)(?:[?#][^"]*)?"' % LOCAL_FILE, body)
    refs += [u.split()[0] for srcset in re.findall(r'\bsrcset="([^"]+)"', body) for u in srcset.split(",")]
    refs += [u[len(SITE_URL):] for u in re.findall(r'"(%s[^"?#]+)' % re.escape(SITE_URL), body)]
    out += ["falta el archivo %s (con esas mayúsculas)" % f for f in sorted(set(refs)) if not exists_exact(root, f)]
    ids = set(re.findall(r'\sid="([^"]+)"', body))
    out += ["el enlace #%s no tiene destino" % a for a in sorted(set(re.findall(r'href="#([^"]+)"', body))) if a not in ids]
    return ["%s: %s" % (name, p) for p in out]


def run_view(b, base_url, run, query, hash_, view):
    params = [p for p in (query, "run=%d" % run) if p]
    if view:
        params.append("view=" + urllib.parse.quote(base64.b64encode(json.dumps(view).encode()).decode(), safe=""))
    t0 = time.time()
    b.call("Page.navigate", url=base_url + "?" + "&".join(params) + ("#" + hash_ if hash_ else ""))
    problems = []
    ready = ("document.readyState === 'complete' && new URLSearchParams(location.search).get('run') === '%d'"
             " && document.getElementById('loadingOverlay').hidden" % run)
    if not b.wait(ready, 240):
        problems.append("la vista no terminó de cargar en 4 minutos")
    secs = time.time() - t0                             # navigation -> loading card closed (polled every 0.25 s)
    time.sleep(1.5)                                    # a mode switch (Realista) may start a moment after load
    b.wait(ready, 240)
    png, still = b.stable_png()
    draws = b.eval(COUNT_FRAME)
    return png, still, draws, problems + ["error de consola: " + e for e in b.errors()], secs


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
    assert summary_diff(flat({"a": {"b": [100, "x"]}, "c": 1}), flat({"a": {"b": [100.5, "y"]}, "d": 1})) == [
        "resumen: a.b.1 era 'x' y ahora da 'y'", "resumen: c ya no está", "resumen: d es nuevo (correr con --update)"]
    page = argv[argv.index("--servicio") + 1] if "--servicio" in argv else os.path.join(SITE, "servicio.html")
    if not os.path.isfile(page):
        fail("no existe la página de venta %s (pasá la ruta con --servicio)" % page)
    bad = 0
    for what, problems in (("avisos de los paneles", check_avisos()), (os.path.abspath(page), check_servicio(page)),
                           ("páginas del sitio (%s)" % SITE, check_site())):
        print("%-5s %s" % ("OK" if not problems else "FALLA", what))
        for p in problems:
            print("        -", p)
        bad += bool(problems)
    urls = build(any(VIEWS[n][4:] and VIEWS[n][4].get("page") == "demo" for n in only))
    b = Browser(find_browser())
    try:
        for run, name in enumerate(only, 1):
            query, hash_, view, budget = VIEWS[name][:4]
            extra = VIEWS[name][4] if VIEWS[name][4:] else {}
            w, h = extra.get("size", (W, H))
            b.size(w, h, "size" in extra)                # a phone-sized view is a phone
            png, still, draws, problems, secs = run_view(b, urls[extra.get("page", "")], run, query, hash_, view)
            if name == "plan":
                problems += check_summary(b, update)
            shot = os.path.join(OUT, name + ".png")
            open(shot, "wb").write(png)
            if not draws:
                problems.append("no se dibujó ningún cuadro")
            elif draws > budget:
                problems.append("draw calls %d > presupuesto %d" % (draws, budget))
            img = Image.open(shot).convert("RGB").resize((w // 2, h // 2), Image.BOX)
            ref = os.path.join(REF, name + ".png")
            if update:
                img.save(ref, optimize=True)
                verdict = "referencia actualizada"
            elif not os.path.isfile(ref):
                problems.append("no hay referencia (correr con --update)")
                verdict = "sin referencia"
            else:
                diff = ImageChops.difference(Image.open(ref).convert("RGB"), img).convert("L")
                pct = sum(diff.histogram()[17:]) * 100.0 / (img.width * img.height)
                verdict = "difiere %.2f%% de los píxeles" % pct
                if pct > tol:
                    problems.append("la captura difiere %.2f%% > tolerancia %.2f%% (ver %s-diff.png)" % (pct, tol, name))
                    diff.point(lambda x: min(255, x * 4)).save(os.path.join(OUT, name + "-diff.png"))
            print("%-5s %-12s draw calls %5s/%-5d lista en %4.1f s  %s%s" % ("OK" if not problems else "FALLA", name, draws, budget, secs,
                                                                             verdict, "" if still else " (vista animada)"))
            for p in problems:
                print("        -", p)
            bad += bool(problems)
    finally:
        b.close()
    print("\n%d chequeos con problemas (servicio.html y %d vistas)" % (bad, len(only)) if bad else "\nTodo OK (servicio.html y %d vistas)" % len(only))
    return 1 if bad else 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
