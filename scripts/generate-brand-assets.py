from pathlib import Path
import argparse
import cairosvg
from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
SVG = ROOT / "assets" / "hasale-icon.svg"
PNG = ROOT / "app" / "www" / "hasale-icon.png"

def render(size):
    data = cairosvg.svg2png(url=str(SVG), output_width=size, output_height=size)
    return Image.open(__import__("io").BytesIO(data)).convert("RGBA")

def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--target", choices=["web", "android", "windows", "all"], default="all")
    args = parser.parse_args()
    PNG.parent.mkdir(parents=True, exist_ok=True)
    if args.target in ("web", "all"):
        for size in (192, 512):
            render(size).save(PNG.parent / f"icon-{size}.png", optimize=True)
        render(1024).save(PNG, optimize=True)
    if args.target in ("android", "all"):
        res = ROOT / "android" / "app" / "src" / "main" / "res"
        sizes = {"mdpi":48, "hdpi":72, "xhdpi":96, "xxhdpi":144, "xxxhdpi":192}
        for density, size in sizes.items():
            folder = res / f"mipmap-{density}"
            folder.mkdir(parents=True, exist_ok=True)
            render(size).save(folder / "ic_launcher.png", optimize=True)
            render(size).save(folder / "ic_launcher_round.png", optimize=True)
        anydpi = res / "mipmap-anydpi-v26"
        anydpi.mkdir(parents=True, exist_ok=True)
        (anydpi / "ic_launcher.xml").write_text('''<?xml version="1.0" encoding="utf-8"?>\n<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android"><background android:drawable="@color/hasale_icon_background"/><foreground android:drawable="@mipmap/ic_launcher_foreground"/></adaptive-icon>\n''', encoding="utf-8")
        (anydpi / "ic_launcher_round.xml").write_text('''<?xml version="1.0" encoding="utf-8"?>\n<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android"><background android:drawable="@color/hasale_icon_background"/><foreground android:drawable="@mipmap/ic_launcher_foreground"/></adaptive-icon>\n''', encoding="utf-8")
        fg = res / "mipmap-xxxhdpi"
        render(432).save(fg / "ic_launcher_foreground.png", optimize=True)
        values = res / "values"
        values.mkdir(parents=True, exist_ok=True)
        (values / "hasale_icon.xml").write_text('''<?xml version="1.0" encoding="utf-8"?>\n<resources><color name="hasale_icon_background">#0879EE</color></resources>\n''', encoding="utf-8")
    if args.target in ("windows", "all"):
        out = ROOT / "assets" / "hasale.ico"
        out.parent.mkdir(parents=True, exist_ok=True)
        render(256).save(out, format="ICO", sizes=[(256,256),(128,128),(64,64),(48,48),(32,32),(16,16)])
    print(f"HASALE assets generated for {args.target}")

if __name__ == "__main__":
    main()
