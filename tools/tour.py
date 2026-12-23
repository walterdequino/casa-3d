"""Graba el recorrido automático del visor (modo #tour) en MP4 para el video promocional.

Uso:
  python -I tools/tour.py                          horizontal (1920×1080, versión larga ~91 s) y vertical (1080×1920, ~40 s)
  python -I tools/tour.py --format feed            solo uno: horizontal | vertical | feed (4:5, 1080×1350, ~40 s) | both | all
  python -I tools/tour.py --fps 30 --page ../casa-3d-demo/demo.html --version short
  python -I tools/tour.py --format vertical --version clima    cápsula de novedades: clima | wifi | seguridad | pared |
                                                               preguntas | terminaciones | novedades (sale novedad-<v>-<f>.*)
  python -I tools/tour.py --solo-redes             no graba: rehace las copias (redes, web, portadas) desde los MP4 ya grabados
  python -I tools/tour.py --solo-redes --audio pista.mp3 --voz locucion.mp3     les agrega música y/o locución
  python -I tools/tour.py --promo                  no graba: captura las imágenes de STILLS (promo/plano.webp, electrica,
                                                   red-wifi, sanitaria, seguridad, clima y solar) desde la demo (#snap=)
Abre la página en Edge/Chrome sin ventana (con la GPU), sirve la raíz del repo por http (texturas y renders son relativos),
avanza __tour.seek(t) cuadro por cuadro, captura cada uno y lo pasa a ffmpeg: H.264 yuv420p, CRF 18, faststart.
Salida en tools/out/video/ (o --out), siempre las tres versiones de cada formato más las portadas:
  tour-<formato>.mp4          master de alta calidad, sin audio, y tour-<formato>.srt (los textos en pantalla, para subtitular)
  tour-<formato>-redes.mp4    para redes y WhatsApp, menos de 16 MB (ver COPIES: tamaño, CRF, tope de bitrate y peso máximo)
  tour-<formato>-web.mp4      liviano (< 5 MB) para la página; el vertical se copia además a promo/tour.mp4 con su
                              portada promo/tour-poster.webp, que es lo que muestra servicio.html
  tour-<formato>-portada-N.jpg  3 cuadros clave con su texto en pantalla, para usar de portada (horizontal 1280×720,
                              vertical 1080×1920, feed 1080×1350)
Con --version clima|wifi|seguridad|pared|preguntas|terminaciones|novedades el prefijo pasa a novedad-<versión>-<formato>:
nunca pisa tour-<formato>* ni toca promo/, y copia lo publicable a CASA3D_VIDEOS igual que el recorrido principal.
Con la variable CASA3D_VIDEOS=<carpeta>, lo que se publica (cada -redes.mp4 y sus portadas) se copia además a esa carpeta
(no con --out).
--audio mezcla una pista de música (se repite si es más corta, con fundido de entrada y salida) y --voz una locución; con
las dos, la música baja sola debajo de la voz. El audio va en las copias redes y web; el master queda mudo. Guardá la
licencia de cada pista junto al archivo.
Grabá siempre la demo anónima recién generada (python -I tools/demo.py): el recorrido vive en las fuentes del visor.
Textos, tiempos y fotos (renders): objeto TOUR al principio de tools/src/js/35-tour.js. Para grabar con OBS en cambio,
abrí demo.html#tour (o #tour=vertical, #tour=feed) en el navegador: se reproduce solo, en tiempo real.
Requiere ffmpeg (una vez: winget install Gyan.FFmpeg): variable FFMPEG con la ruta, o en el PATH.
"""
import argparse, base64, io, os, re, shutil, subprocess, sys, time

TOOLS = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, TOOLS)                        # -I leaves the script's folder out of sys.path
import check                                     # noqa: E402  DevTools client, http server and browser lookup
import renders                                   # noqa: E402  smaller copies of the promo stills

OUT = os.path.join(TOOLS, "out", "video")
PROMO = renders.PROMO                            # promo/ of the demo site (renders.SITE)
VIDEOS = os.environ.get("CASA3D_VIDEOS")         # optional folder that also gets what is posted: -redes copies and covers
SIZES = {"horizontal": (1920, 1080), "vertical": (1080, 1920), "feed": (1080, 1350)}
NOVEDADES = ("clima", "wifi", "seguridad", "pared", "preguntas", "terminaciones", "novedades")
VERSIONS = ("short", "long", *NOVEDADES)
GPU = ("--enable-gpu", "--ignore-gpu-blocklist", "--mute-audio")   # check.py pins SwiftShader for pixel-stable references
# Copies re-encoded from the master: suffix -> format -> (size, CRF, max video bitrate kbit/s, audio kbit/s, size target MB)
COPIES = {
    "redes": {"horizontal": ((1280, 720), 28, 4000, 160, 16), "vertical": ((1080, 1920), 26, 5000, 160, 16),   # 16 MB: WhatsApp Status
              "feed": ((1080, 1350), 26, 5000, 160, 16)},
    "web": {"horizontal": ((854, 480), 28, 400, 64, 5), "vertical": ((720, 1280), 28, 800, 96, 5), "feed": ((720, 900), 28, 800, 96, 5)},
}
PAGE_FORMAT = "vertical"                         # the one servicio.html embeds (promo/tour.mp4 + promo/tour-poster.webp)
COVERS = (1, 0, -2)                              # captions whose mid frame becomes a cover: renders (the page's poster), opening, last before the end
COVER_WIDTH = {"horizontal": 1280}               # YouTube thumbnail size; the other formats keep the master's (1080 wide)
# --promo: stills of the viewer for servicio.html, file -> #snap= view (34-startup.js), taken from the demo like the video
# (no brands, no town): a 1200×750 window, WebP as renders.py makes them. renders.py then makes their smaller copies.
STILLS = {"plano.webp": "plan", "electrica.webp": "elec", "red-wifi.webp": "red", "sanitaria.webp": "agua:3d",
          "seguridad.webp": "seg", "clima.webp": "hvac", "solar.webp": "solar"}
STILL_SIZE, STILL_QUALITY = (1200, 750), 82
# widgets that filtering software injects next to <body> (35-tour.js drops them from the video the same way)
STRAYS = "for (const e of [...document.documentElement.children]) if (e !== document.head && e !== document.body) e.remove()"


def find_ffmpeg():
    cands = [os.environ.get("FFMPEG", ""), shutil.which("ffmpeg") or "",
             os.path.join(os.environ.get("LOCALAPPDATA", ""), "Microsoft", "WinGet", "Links", "ffmpeg.exe")]   # PATH not refreshed yet
    return next((c for c in cands if c and os.path.isfile(c)), None) or check.fail(
        "no encontré ffmpeg: instalalo (winget install Gyan.FFmpeg) o definí la variable FFMPEG con la ruta")


def srt_time(t):
    ms = round(t * 1000)
    return "%02d:%02d:%02d,%03d" % (ms // 3600000, ms // 60000 % 60, ms // 1000 % 60, ms % 1000)


def stem(fmt, version):
    """Output filename stem: tour-<fmt> for the main tour, novedad-<version>-<fmt> for feature videos."""
    return ("novedad-%s-%s" % (version, fmt)) if version in NOVEDADES else ("tour-%s" % fmt)


def record(url, fmt, fps, version, ffmpeg, exe):
    w, h = SIZES[fmt]
    name = os.path.join(OUT, stem(fmt, version))
    b = check.Browser(exe, w, h, flags=GPU, probe=None)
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


def srt_spans(base):
    """[(from s, to s)] of every caption in <base>.srt."""
    secs = lambda h, m, s_, ms: int(h) * 3600 + int(m) * 60 + int(s_) + int(ms) / 1000
    stamp = r"(\d+):(\d+):(\d+),(\d+)"
    text = open(os.path.join(OUT, "%s.srt" % base), encoding="utf-8").read()
    return [(secs(*m.groups()[:4]), secs(*m.groups()[4:])) for m in re.finditer(stamp + " --> " + stamp, text)]


def run(cmd, what):
    if subprocess.run(cmd).returncode:
        check.fail("ffmpeg terminó con error al hacer " + what)


def audio_args(music, voice, dur, kbps):
    """ffmpeg inputs (after the video, input 0) and output options for the sound track: looped music with fades, the voice
    over it, and the music ducked under the voice when both are given."""
    if not (music or voice):
        return [], ["-an"]
    ins = (["-stream_loop", "-1", "-i", music] if music else []) + (["-i", voice] if voice else [])
    fades = "afade=t=in:d=1,afade=t=out:st=%.2f:d=2" % max(0, dur - 2)
    if music and voice:
        graph = ("[1:a]aresample=48000,volume=0.8,%s[m];[2:a]aresample=48000,asplit[v][key];"
                 "[m][key]sidechaincompress=threshold=0.03:ratio=8:attack=20:release=500[duck];"
                 "[duck][v]amix=inputs=2:duration=first:normalize=0[a]" % fades)
    else:
        graph = "[1:a]aresample=48000%s[a]" % ("," + fades if music else "")
    return ins, ["-filter_complex", graph, "-map", "0:v", "-map", "[a]", "-c:a", "aac", "-b:a", "%dk" % kbps, "-t", "%.3f" % dur]


def copy(ffmpeg, fmt, kind, music, voice, base):
    """<base>-<kind>.mp4 next to the master <base>.mp4: smaller H.264, same frames, no re-render."""
    (w, h), crf, kbps, akbps, target = COPIES[kind][fmt]
    src, dst = (os.path.join(OUT, "%s%s.mp4" % (base, s)) for s in ("", "-" + kind))
    if not os.path.isfile(src):
        check.fail("no existe %s: grabalo primero (sin --solo-redes)" % src)
    ins, out = audio_args(music, voice, srt_spans(base)[-1][1], akbps)
    run([ffmpeg, "-loglevel", "error", "-y", "-i", src, *ins, "-vf", "scale=%d:%d:flags=lanczos" % (w, h), "-r", "30",
         "-c:v", "libx264", "-profile:v", "high", "-preset", "slow", "-crf", str(crf), "-maxrate", "%dk" % kbps,
         "-bufsize", "%dk" % (2 * kbps), "-pix_fmt", "yuv420p", "-movflags", "+faststart", *out, dst], dst)
    mb = os.path.getsize(dst) / 1e6
    print("%s: %s (%d×%d, %.1f MB%s)" % (fmt, dst, w, h, mb, "" if mb <= target else ", MÁS que los %d MB previstos" % target))
    return mb <= target


def still(ffmpeg, src, t, dst, width=None):
    run([ffmpeg, "-loglevel", "error", "-y", "-ss", "%.2f" % t, "-i", src, "-frames:v", "1", "-update", "1", "-q:v", "3",
         *(["-vf", "scale=%d:-2:flags=lanczos" % width] if width else []), dst], dst)


def share(fmt, base):
    """Copies what is posted (the -redes video and the covers of one format) from OUT to VIDEOS."""
    os.makedirs(VIDEOS, exist_ok=True)
    for f in ["%s-redes.mp4" % base] + ["%s-portada-%d.jpg" % (base, n) for n in range(1, len(COVERS) + 1)]:
        shutil.copyfile(os.path.join(OUT, f), os.path.join(VIDEOS, f))
    print("%s: %s-redes.mp4 y portadas copiados a %s" % (fmt, base, VIDEOS))


def copies(ffmpeg, fmt, music, voice, promo, version=None):
    """Everything derived from one master: social and web copies, cover frames and, for PAGE_FORMAT, the page's video."""
    base, is_novedad = stem(fmt, version), version in NOVEDADES
    ok = [copy(ffmpeg, fmt, kind, music, voice, base) for kind in COPIES]
    master, spans = os.path.join(OUT, "%s.mp4" % base), srt_spans(base)
    for n, i in enumerate(COVERS, 1):
        still(ffmpeg, master, sum(spans[i]) / 2, os.path.join(OUT, "%s-portada-%d.jpg" % (base, n)), COVER_WIDTH.get(fmt))
    print("%s: %d portadas %s-portada-N.jpg" % (fmt, len(COVERS), base))
    if promo and VIDEOS:
        share(fmt, base)
    if promo and not is_novedad and fmt == PAGE_FORMAT:
        from PIL import Image
        shutil.copyfile(os.path.join(OUT, "%s-web.mp4" % base), os.path.join(PROMO, "tour.mp4"))
        poster = os.path.join(OUT, "%s-poster.jpg" % base)
        still(ffmpeg, master, sum(spans[COVERS[0]]) / 2, poster, COPIES["web"][fmt][0][0])
        Image.open(poster).save(os.path.join(PROMO, "tour-poster.webp"), "WEBP", quality=STILL_QUALITY, method=6)   # about half the JPG
        print("%s: promo/tour.mp4 y promo/tour-poster.webp actualizados (servicio.html)" % fmt)
    return all(ok)


def stills(url, exe, folder):
    """STILLS: each #snap= view of the page in a STILL_SIZE window, once the loading card is gone and the frame is still."""
    from PIL import Image
    ready = "document.readyState === 'complete' && document.getElementById('loadingOverlay').hidden"
    b = check.Browser(exe, *STILL_SIZE, flags=GPU, probe=None)
    try:
        for name, snap in STILLS.items():
            b.call("Page.navigate", url="%s?q=high&still=%s#snap=%s" % (url, snap, snap))   # the query forces a new page per still
            if not b.wait(ready, 240):
                check.fail("la vista #snap=%s no terminó de cargar en 4 minutos" % snap)
            time.sleep(1.5)                      # a mode switch may start a moment after load (as in check.py)
            b.wait(ready, 240)
            b.eval(STRAYS)
            dst = os.path.join(folder, name)
            Image.open(io.BytesIO(b.stable_png()[0])).convert("RGB").save(dst, "WEBP", quality=STILL_QUALITY, method=6)
            print("%s (%d×%d, %.0f KB)" % (dst, *STILL_SIZE, os.path.getsize(dst) / 1024))
        errors = b.errors()
    finally:
        b.close()
    for e in errors:
        print("  error de consola:", e)
    renders.promo(folder)                        # their smaller copies for the page's srcset
    return not errors


def main():
    sys.stdout.reconfigure(encoding="utf-8")
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--format", choices=[*SIZES, "both", "all"], default="both", help="both: horizontal y vertical; all: los tres")
    ap.add_argument("--fps", type=int, default=30)
    ap.add_argument("--page", default=os.path.join(renders.SITE, "demo.html"), help="visor compilado (por defecto el demo.html del sitio)")
    ap.add_argument("--version", choices=VERSIONS, help="por defecto: larga en horizontal, corta en vertical; las demás salen como novedad-<v>-<f>.*")
    only = ap.add_mutually_exclusive_group()
    only.add_argument("--solo-redes", action="store_true", help="no graba: rehace redes, web y portadas desde los MP4 existentes")
    ap.add_argument("--audio", help="pista de música para las copias redes y web (mp3, wav, m4a...)")
    ap.add_argument("--voz", help="locución para las copias redes y web; con --audio, la música baja debajo de la voz")
    only.add_argument("--promo", action="store_true", help="no graba: captura %s de --page en promo/ (o en --out)" % ", ".join(STILLS))
    ap.add_argument("--out", help="carpeta de salida (por defecto tools/out/video; con otra no se toca promo/ ni CASA3D_VIDEOS)")
    a = ap.parse_args()
    global OUT
    promo, OUT = not a.out, os.path.abspath(a.out) if a.out else OUT
    formats = {"both": ["horizontal", "vertical"], "all": list(SIZES)}.get(a.format, [a.format])
    for f in (a.audio, a.voz):
        if f and not os.path.isfile(f):
            check.fail("no existe " + f)
    ffmpeg = None if a.promo else find_ffmpeg()
    if a.solo_redes:
        return 0 if all([copies(ffmpeg, f, a.audio, a.voz, promo, a.version) for f in formats]) else 1
    page = os.path.abspath(a.page)
    if not os.path.isfile(page):
        check.fail("no existe %s (generalo con python -I tools/demo.py)" % page)
    exe = check.find_browser()
    os.makedirs(OUT, exist_ok=True)
    url = check.serve({"/__tour.html": page}) + "/__tour.html"
    if a.promo:
        return 0 if stills(url, exe, PROMO if promo else OUT) else 1
    ok = [r for f in formats for r in (record(url, f, a.fps, a.version, ffmpeg, exe), copies(ffmpeg, f, a.audio, a.voz, promo, a.version))]
    return 0 if all(ok) else 1


if __name__ == "__main__":
    sys.exit(main())
