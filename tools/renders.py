"""WebP copies of the gallery renders: renders/render-*.jpg -> renders/<name>-900.webp and <name>-1200.webp; and the smaller
copies of the sales page's 1200 px captures: promo/<name>.webp -> promo/<name>-600.webp (terreno also -480, the hero's inset).

Usage: python -I tools/renders.py   (gallery: only writes the missing ones: a fresh clone's file dates say nothing, so after
replacing a JPG delete its two WebP copies; promo: rewritten every run, the same bytes while the capture is the same)
The viewer's gallery (tools/src/js/31-gallery.js) loads the WebP through srcset; the JPGs stay as the originals.
The originals are 1200 px wide, so that is the large size: add a wider one here and in the gallery when bigger renders exist.
servicio.html lists the promo copies in the srcset of each capture (tools/tour.py --promo makes the captures).
"""
import glob, os

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DIR = os.path.join(ROOT, "renders")
WIDTHS = (900, 1200)
# the public demo site (demo.html, servicio.html, promo/, its renders): a sibling clone of its own repo, not this one
SITE = os.environ.get("CASA3D_SITE") or os.path.join(os.path.dirname(ROOT), "casa-3d-demo")
PROMO = os.path.join(SITE, "promo")
# promo capture -> widths of its copies: 600 for the cards of servicio.html, 480 for the hero's inset
PROMO_WIDTHS = {"terreno.webp": (480, 600), **dict.fromkeys(["noche.webp", "plano.webp", "medir.webp", "interior-1a-persona.webp",
                "electrica.webp", "sanitaria.webp", "red-wifi.webp", "seguridad.webp", "clima.webp", "solar.webp"], (600,))}


def promo(folder=PROMO):
    """The smaller copies of the captures in PROMO_WIDTHS found in folder."""
    from PIL import Image
    made = 0
    for name, widths in PROMO_WIDTHS.items():
        src = os.path.join(folder, name)
        if not os.path.isfile(src):
            continue
        im = Image.open(src).convert("RGB")
        for w in widths:
            im.resize((w, round(im.height * w / im.width)), Image.LANCZOS).save("%s-%d.webp" % (src[:-5], w), "WEBP", quality=82, method=6)
            made += 1
    print("promo: %d WebP chicos en %s" % (made, folder))


def main():
    from PIL import Image
    made = 0
    for jpg in sorted(glob.glob(os.path.join(DIR, "render-*.jpg"))):
        for w in WIDTHS:
            out = "%s-%d.webp" % (jpg[:-4], w)
            if os.path.isfile(out):
                continue
            im = Image.open(jpg).convert("RGB")
            w = min(w, im.width)                               # never upscale
            im.resize((w, round(im.height * w / im.width)), Image.LANCZOS).save(out, "WEBP", quality=82, method=6)
            made += 1
    print("renders: %d WebP nuevos en %s" % (made, DIR))
    promo()


if __name__ == "__main__":
    main()
