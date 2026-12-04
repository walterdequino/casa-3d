"""Graba el recorrido automático del visor (modo #tour) en MP4 para el video promocional, sin audio.

Uso:
  python -I tools/tour.py                          horizontal (1920×1080, versión larga ~75 s) y vertical (1080×1920, ~40 s)
  python -I tools/tour.py --format vertical        solo uno: horizontal | vertical | both
  python -I tools/tour.py --fps 30 --page demo.html --version short
Abre la página en Edge/Chrome sin ventana (con la GPU), sirve la raíz del repo por http (texturas y renders son relativos),
avanza __tour.seek(t) cuadro por cuadro, captura cada uno y lo pasa a ffmpeg: H.264 yuv420p, CRF 18, faststart.
Salida: tools/out/video/tour-<formato>.mp4 y tour-<formato>.srt (los textos en pantalla, para subtitular).
Grabá siempre la demo anónima recién generada (python -I tools/demo.py): el recorrido vive en las fuentes del visor.
Textos, tiempos, marca y WhatsApp: objeto TOUR al principio de tools/src/js/35-tour.js. Para grabar con OBS en cambio,
abrí demo.html#tour (o #tour=vertical) en el navegador: se reproduce solo, en tiempo real.
Requiere ffmpeg (una vez: winget install Gyan.FFmpeg): variable FFMPEG con la ruta, o en el PATH.
"""
import argparse, base64, functools, http.server, json, os, shutil, socket, subprocess, sys, tempfile, threading, time, urllib.parse, urllib.request

TOOLS = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(TOOLS)
sys.path.insert(0, TOOLS)                        # -I leaves the script's folder out of sys.path
import check                                     # noqa: E402  DevTools client and browser lookup

OUT = os.path.join(TOOLS, "out", "video")
SIZES = {"horizontal": (1920, 1080), "vertical": (1080, 1920)}


class Browser(check.Browser):
    """check.py's DevTools client on the GPU at the video size (check.py pins SwiftShader for pixel-stable references)."""

    def __init__(self, exe, w, h):
        self.prof = tempfile.mkdtemp(prefix="casa3d-tour-")
        self.proc = subprocess.Popen([exe, "--headless=new", "--hide-scrollbars", "--enable-gpu", "--ignore-gpu-blocklist",
                                      "--enable-unsafe-swiftshader", "--no-first-run", "--disable-extensions", "--mute-audio",
                                      "--remote-debugging-port=0", "--user-data-dir=" + self.prof, "--window-size=%d,%d" % (w, h),
                                      "about:blank"], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        port_file = os.path.join(self.prof, "DevToolsActivePort")
        for _ in range(100):
            if os.path.isfile(port_file) and open(port_file).read().strip():
                break
            time.sleep(0.2)
        else:
            self.close(); check.fail("el navegador no abrió el puerto de DevTools")
        port = open(port_file).read().split()[0]
        pages = json.load(urllib.request.urlopen("http://127.0.0.1:%s/json/list" % port))
        u = urllib.parse.urlsplit(next(p for p in pages if p["type"] == "page")["webSocketDebuggerUrl"])
        self.sock = socket.create_connection((u.hostname, u.port))
        self.f = self.sock.makefile("rb")
        self.sock.sendall(("GET %s HTTP/1.1\r\nHost: %s\r\nUpgrade: websocket\r\nConnection: Upgrade\r\n"
                           "Sec-WebSocket-Key: %s\r\nSec-WebSocket-Version: 13\r\n\r\n"
                           % (u.path, u.netloc, base64.b64encode(os.urandom(16)).decode())).encode())
        if b" 101 " not in self.f.readline():
            check.fail("DevTools rechazó la conexión")
        while self.f.readline() not in (b"\r\n", b""):
            pass
        self.id, self.events = 0, []
        for m in ("Page.enable", "Runtime.enable", "Log.enable"):
            self.call(m)
        self.call("Emulation.setDeviceMetricsOverride", width=w, height=h, deviceScaleFactor=1, mobile=False)


def find_ffmpeg():
    cands = [os.environ.get("FFMPEG", ""), shutil.which("ffmpeg") or "",
             os.path.join(os.environ.get("LOCALAPPDATA", ""), "Microsoft", "WinGet", "Links", "ffmpeg.exe")]   # PATH not refreshed yet
    return next((c for c in cands if c and os.path.isfile(c)), None) or check.fail(
        "no encontré ffmpeg: instalalo (winget install Gyan.FFmpeg) o definí la variable FFMPEG con la ruta")


def serve(page):
    """Repo root over http (textures/, render-*.jpg); the page itself at /__tour.html, wherever it was built."""
    class Handler(http.server.SimpleHTTPRequestHandler):
        def translate_path(self, path):
            return page if urllib.parse.urlsplit(path).path == "/__tour.html" else super().translate_path(path)

        def log_message(self, *args):
            pass

    class Server(http.server.ThreadingHTTPServer):
        def handle_error(self, request, client_address):   # the browser drops keep-alive sockets on exit
            pass

    srv = Server(("127.0.0.1", 0), functools.partial(Handler, directory=ROOT))
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    return "http://127.0.0.1:%d/__tour.html" % srv.server_address[1]


def srt_time(t):
    ms = round(t * 1000)
    return "%02d:%02d:%02d,%03d" % (ms // 3600000, ms // 60000 % 60, ms // 1000 % 60, ms % 1000)


def record(url, fmt, fps, version, ffmpeg, exe):
    w, h = SIZES[fmt]
    name = os.path.join(OUT, "tour-" + fmt)
    b = Browser(exe, w, h)
    try:
        b.call("Page.navigate", url="%s?q=high#tour=%s%s" % (url, fmt, ":" + version if version else ""))
        if not b.wait("!!(window.__tour && (__tour.ready || __tour.error))", 300):
            check.fail("el recorrido no quedó listo en 5 minutos (¿la página tiene el modo #tour? regenerala)")
        if b.eval("__tour.error"):
            check.fail("el recorrido falló al prepararse:\n" + "\n".join(b.errors() or [b.eval("__tour.error")]))
        duration, captions = b.eval("__tour.duration"), b.eval("__tour.captions")
        with open(name + ".srt", "w", encoding="utf-8", newline="\n") as f:
            for i, (a, z, text) in enumerate(captions, 1):
                f.write("%d\n%s --> %s\n%s\n\n" % (i, srt_time(a), srt_time(z), text))
        frames = round(duration * fps)
        ff = subprocess.Popen([ffmpeg, "-loglevel", "error", "-y", "-f", "image2pipe", "-framerate", str(fps), "-c:v", "png", "-i", "-",
                               "-c:v", "libx264", "-preset", "slow", "-crf", "18", "-pix_fmt", "yuv420p", "-movflags", "+faststart",
                               name + ".mp4"], stdin=subprocess.PIPE)
        t0 = time.time()
        try:
            for i in range(frames):
                b.eval("__tour.seek(%r)" % (i / fps))
                ff.stdin.write(base64.b64decode(b.call("Page.captureScreenshot", format="png", optimizeForSpeed=True)["data"]))
                if i % (fps * 5) == 0:
                    print("  %s %5.1f / %.0f s de video (%.0f s)" % (fmt, i / fps, duration, time.time() - t0), flush=True)
        finally:
            ff.stdin.close()
            if ff.wait():
                check.fail("ffmpeg terminó con error %d" % ff.returncode)
        errors = b.errors()
    finally:
        b.close()
    print("%s: %s.mp4 (%d cuadros, %.1f s, %.1f MB) + .srt en %.0f s" % (fmt, name, frames, frames / fps,
                                                                        os.path.getsize(name + ".mp4") / 1e6, time.time() - t0))
    for e in errors:
        print("  error de consola:", e)
    return not errors


def main():
    sys.stdout.reconfigure(encoding="utf-8")
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--format", choices=["horizontal", "vertical", "both"], default="both")
    ap.add_argument("--fps", type=int, default=30)
    ap.add_argument("--page", default=os.path.join(ROOT, "demo.html"), help="visor compilado (por defecto demo.html)")
    ap.add_argument("--version", choices=["short", "long"], help="por defecto: larga en horizontal, corta en vertical")
    a = ap.parse_args()
    page = os.path.abspath(a.page)
    if not os.path.isfile(page):
        check.fail("no existe %s (generalo con python -I tools/demo.py)" % page)
    ffmpeg, exe = find_ffmpeg(), check.find_browser()
    os.makedirs(OUT, exist_ok=True)
    url = serve(page)
    ok = [record(url, f, a.fps, a.version, ffmpeg, exe) for f in (["horizontal", "vertical"] if a.format == "both" else [a.format])]
    return 0 if all(ok) else 1


if __name__ == "__main__":
    sys.exit(main())
