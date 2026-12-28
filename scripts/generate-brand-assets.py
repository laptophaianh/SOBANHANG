from pathlib import Path
import argparse
import base64
import io
from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / "assets" / "hasale-logo-approved.jpg.b64"

def load_approved_logo():
    # Exact user-approved artwork. Decode the supplied image; do not redraw,
    # crop, recolor, add borders, or overlay text.
    raw = base64.b64decode(SOURCE.read_text(encoding="ascii"), validate=True)
    return Image.open(io.BytesIO(raw)).convert("RGBA")

def render(size):
    # Keep the approved artwork unchanged; make only the four outer corners transparent.
    source = load_approved_logo().resize((size, size), Image.Resampling.LANCZOS)
    mask = Image.new("L", (size, size), 0)
    from PIL import ImageDraw
    draw = ImageDraw.Draw(mask)
    draw.rounded_rectangle((0, 0, size - 1, size - 1), radius=round(size * 0.18), fill=255)
    source.putalpha(mask)
    return source

def render_adaptive_foreground(size):
    # Leave safe padding so Android launcher masks do not clip the approved red frame.
    artwork_size = round(size * 0.78)
    artwork = render(artwork_size)
    canvas = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    canvas.alpha_composite(artwork, ((size - artwork_size) // 2, (size - artwork_size) // 2))
    return canvas

def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--target", choices=["web", "android", "windows", "all"], default="all")
    target = parser.parse_args().target
    if target in ("web", "all"):
        out = ROOT / "app" / "www"
        out.mkdir(parents=True, exist_ok=True)
        render(192).save(out / "icon-192.png", optimize=True)
        render(512).save(out / "icon-512.png", optimize=True)
        render(1024).save(out / "hasale-icon.png", optimize=True)
    if target in ("android", "all"):
        res = ROOT / "android" / "app" / "src" / "main" / "res"
        for density, size in {"mdpi":48,"hdpi":72,"xhdpi":96,"xxhdpi":144,"xxxhdpi":192}.items():
            folder = res / f"mipmap-{density}"
            folder.mkdir(parents=True, exist_ok=True)
            render(size).save(folder / "ic_launcher.png", optimize=True)
            render(size).save(folder / "ic_launcher_round.png", optimize=True)
        folder = res / "mipmap-xxxhdpi"
        # Keep the complete approved artwork in the adaptive foreground too.
        render_adaptive_foreground(432).save(folder / "ic_launcher_foreground.png", optimize=True)
        anydpi = res / "mipmap-anydpi-v26"
        anydpi.mkdir(parents=True, exist_ok=True)
        xml = '<?xml version="1.0" encoding="utf-8"?>\n<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android"><background android:drawable="@color/hasale_icon_background"/><foreground android:drawable="@mipmap/ic_launcher_foreground"/></adaptive-icon>\n'
        (anydpi / "ic_launcher.xml").write_text(xml, encoding="utf-8")
        (anydpi / "ic_launcher_round.xml").write_text(xml, encoding="utf-8")
        values = res / "values"
        values.mkdir(parents=True, exist_ok=True)
        (values / "hasale_icon.xml").write_text('<?xml version="1.0" encoding="utf-8"?>\n<resources><color name="hasale_icon_background">#00000000</color></resources>\n', encoding="utf-8")
    if target in ("windows", "all"):
        out = ROOT / "assets" / "hasale.ico"
        out.parent.mkdir(parents=True, exist_ok=True)
        render(256).save(out, format="ICO", sizes=[(256,256),(128,128),(64,64),(48,48),(32,32),(16,16)])
    print(f"HASALE approved logo assets generated for {target}")

if __name__ == "__main__":
    main()
