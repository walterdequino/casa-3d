"""WebP copies of the gallery renders: renders/render-*.jpg -> renders/<name>-900.webp and <name>-1200.webp.

Usage: python -I tools/renders.py   (only writes the ones missing or older than their JPG)
The viewer's gallery (tools/src/js/31-gallery.js) loads the WebP through srcset; the JPGs stay as the originals.
The originals are 1200 px wide, so that is the large size: add a wider one here and in the gallery when bigger renders exist.
"""
import glob, os

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DIR = os.path.join(ROOT, "renders")
WIDTHS = (900, 1200)


def main():
    from PIL import Image
    made = 0
    for jpg in sorted(glob.glob(os.path.join(DIR, "render-*.jpg"))):
        for w in WIDTHS:
            out = "%s-%d.webp" % (jpg[:-4], w)
            if os.path.isfile(out) and os.path.getmtime(out) >= os.path.getmtime(jpg):
                continue
            im = Image.open(jpg).convert("RGB")
            w = min(w, im.width)                               # never upscale
            im.resize((w, round(im.height * w / im.width)), Image.LANCZOS).save(out, "WEBP", quality=82, method=6)
            made += 1
    print("renders: %d WebP nuevos en %s" % (made, DIR))


if __name__ == "__main__":
    main()
