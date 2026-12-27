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
    source = load_approved_logo()
    return source.resize((size, size), Image.Resampling.LANCZOS)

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
        render(432).save(folder / "ic_launcher_foreground.png", optimize=True)
        anydpi = res / "mipmap-anydpi-v26"
        anydpi.mkdir(parents=True, exist_ok=True)
        xml = '<?xml version="1.0" encoding="utf-8"?>\\n<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android"><background android:drawable="@color/hasale_icon_background"/><foreground android:drawable="@mipmap/ic_launcher_foreground"/></adaptive-icon>\\n'
        (anydpi / "ic_launcher.xml").write_text(xml, encoding="utf-8")
        (anydpi / "ic_launcher_round.xml").write_text(xml, encoding="utf-8")
        values = res / "values"
        values.mkdir(parents=True, exist_ok=True)
        (values / "hasale_icon.xml").write_text('<?xml version="1.0" encoding="utf-8"?>\\n<resources><color name="hasale_icon_background">#FFFFFF</color></resources>\\n', encoding="utf-8")
    if target in ("windows", "all"):
        out = ROOT / "assets" / "hasale.ico"
        out.parent.mkdir(parents=True, exist_ok=True)
        render(256).save(out, format="ICO", sizes=[(256,256),(128,128),(64,64),(48,48),(32,32),(16,16)])
    print(f"HASALE approved logo assets generated for {target}")

if __name__ == "__main__":
    main()
