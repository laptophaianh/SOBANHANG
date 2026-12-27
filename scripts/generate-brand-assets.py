from pathlib import Path
import argparse
import base64
import io
import re
from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parents[1]

def load_logo_mark():
    svg = (ROOT / "assets" / "hasale-icon.svg").read_text(encoding="utf-8")
    match = re.search(r"data:image/png;base64,([^\"]+)", svg)
    if not match:
        raise RuntimeError("Missing embedded HA logo mark in assets/hasale-icon.svg")
    raw = base64.b64decode(match.group(1), validate=True)
    mark = Image.open(io.BytesIO(raw)).convert("RGBA")
    return mark

def render(size, tile=True):
    # Use the exact HA symbol extracted from the user's supplied logo; no wordmark.
    mark = load_logo_mark()
    canvas = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    if tile:
        background = Image.new("RGBA", (size, size), (255, 255, 255, 255))
        mask = Image.new("L", (size, size), 0)
        ImageDraw.Draw(mask).rounded_rectangle((0, 0, size-1, size-1), radius=int(size*.22), fill=255)
        background.putalpha(mask)
        canvas = background
    extent = int(size * (0.88 if tile else 0.84))
    mark.thumbnail((extent, extent), Image.Resampling.LANCZOS)
    canvas.alpha_composite(mark, ((size-mark.width)//2, (size-mark.height)//2))
    return canvas

def main():
    p = argparse.ArgumentParser()
    p.add_argument("--target", choices=["web","android","windows","all"], default="all")
    target = p.parse_args().target
    if target in ("web","all"):
        out = ROOT / "app" / "www"
        out.mkdir(parents=True, exist_ok=True)
        render(192).save(out / "icon-192.png", optimize=True)
        render(512).save(out / "icon-512.png", optimize=True)
        render(1024).save(out / "hasale-icon.png", optimize=True)
    if target in ("android","all"):
        res = ROOT / "android" / "app" / "src" / "main" / "res"
        for density, size in {"mdpi":48,"hdpi":72,"xhdpi":96,"xxhdpi":144,"xxxhdpi":192}.items():
            folder = res / f"mipmap-{density}"
            folder.mkdir(parents=True, exist_ok=True)
            render(size).save(folder / "ic_launcher.png", optimize=True)
            render(size).save(folder / "ic_launcher_round.png", optimize=True)
        folder = res / "mipmap-xxxhdpi"
        render(432, tile=False).save(folder / "ic_launcher_foreground.png", optimize=True)
        anydpi = res / "mipmap-anydpi-v26"
        anydpi.mkdir(parents=True, exist_ok=True)
        xml = '<?xml version="1.0" encoding="utf-8"?>\n<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android"><background android:drawable="@color/hasale_icon_background"/><foreground android:drawable="@mipmap/ic_launcher_foreground"/></adaptive-icon>\n'
        (anydpi / "ic_launcher.xml").write_text(xml, encoding="utf-8")
        (anydpi / "ic_launcher_round.xml").write_text(xml, encoding="utf-8")
        values = res / "values"
        values.mkdir(parents=True, exist_ok=True)
        (values / "hasale_icon.xml").write_text('<?xml version="1.0" encoding="utf-8"?>\n<resources><color name="hasale_icon_background">#FFFFFF</color></resources>\n', encoding="utf-8")
    if target in ("windows","all"):
        out = ROOT / "assets" / "hasale.ico"
        out.parent.mkdir(parents=True, exist_ok=True)
        render(256).save(out, format="ICO", sizes=[(256,256),(128,128),(64,64),(48,48),(32,32),(16,16)])
    print(f"HASALE assets generated for {target}")

if __name__ == "__main__":
    main()
