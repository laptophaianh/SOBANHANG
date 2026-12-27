from pathlib import Path
import argparse
import base64
import io
import re
from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parents[1]

def load_logo_mark():
    # Original HA mark embedded from the supplied logo, without the wordmark.
    svg = (ROOT / "assets" / "hasale-icon.svg").read_text(encoding="utf-8")
    match = re.search(r"data:image/png;base64,([^\"]+)", svg)
    if not match:
        raise RuntimeError("Missing embedded HA logo mark in assets/hasale-icon.svg")
    raw = base64.b64decode(match.group(1), validate=True)
    mark = Image.open(io.BytesIO(raw)).convert("RGBA")
    # The supplied 48px source has a large white canvas around the actual HA mark.
    # Alpha-cropping alone keeps that whitespace and makes the launcher logo look tiny.
    # Find the visible artwork against the white source background, then retain a
    # small antialiasing margin so no original strokes are clipped.
    rgb = mark.convert("RGB")
    pixels = rgb.load()
    xs, ys = [], []
    for y in range(mark.height):
        for x in range(mark.width):
            red, green, blue = pixels[x, y]
            if min(red, green, blue) < 242:
                xs.append(x)
                ys.append(y)
    if not xs:
        raise RuntimeError("HA logo mark is empty")
    pad = max(1, round(max(max(xs)-min(xs)+1, max(ys)-min(ys)+1) * 0.035))
    bbox = (
        max(0, min(xs)-pad),
        max(0, min(ys)-pad),
        min(mark.width, max(xs)+1+pad),
        min(mark.height, max(ys)+1+pad),
    )
    return mark.crop(bbox)

def render(size, tile=True):
    mark = load_logo_mark()
    canvas = Image.new("RGBA", (size, size), (255, 255, 255, 0 if not tile else 255))
    if tile:
        mask = Image.new("L", (size, size), 0)
        ImageDraw.Draw(mask).rounded_rectangle((1, 1, size-2, size-2), radius=int(size*.205), fill=255)
        canvas.putalpha(mask)

    # Scale the cropped original mark to the available icon area. The previous
    # thumbnail-only implementation left a 48px logo in the middle of a 1024px tile.
    extent = int(size * (.86 if tile else .82))
    scale = min(extent / mark.width, extent / mark.height)
    logo = mark.resize((max(1, int(mark.width*scale)), max(1, int(mark.height*scale))), Image.Resampling.LANCZOS)
    canvas.alpha_composite(logo, ((size-logo.width)//2, (size-logo.height)//2))

    if tile:
        # Restrained red glass frame and fine white highlights, without covering the logo.
        draw = ImageDraw.Draw(canvas)
        draw.rounded_rectangle((int(size*.025), int(size*.025), int(size*.975), int(size*.975)),
                               radius=int(size*.19), outline=(205, 24, 52, 210), width=max(2, int(size*.012)))
        draw.rounded_rectangle((int(size*.038), int(size*.038), int(size*.962), int(size*.962)),
                               radius=int(size*.178), outline=(255, 255, 255, 235), width=max(1, int(size*.006)))
        draw.arc((int(size*.055), int(size*.035), int(size*.945), int(size*.58)),
                 190, 345, fill=(255, 255, 255, 190), width=max(1, int(size*.008)))
        draw.arc((int(size*.045), int(size*.43), int(size*.955), int(size*.97)),
                 8, 160, fill=(255, 255, 255, 150), width=max(1, int(size*.006)))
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
        # Adaptive launcher foreground must stay inside Android's central safe zone
        # to avoid being clipped by circular/squircle launcher masks.
        mark = load_logo_mark()
        foreground = Image.new("RGBA", (432, 432), (255, 255, 255, 0))
        extent = int(432 * 0.64)
        scale = min(extent / mark.width, extent / mark.height)
        logo = mark.resize((max(1, int(mark.width*scale)), max(1, int(mark.height*scale))), Image.Resampling.LANCZOS)
        foreground.alpha_composite(logo, ((432-logo.width)//2, (432-logo.height)//2))
        foreground.save(folder / "ic_launcher_foreground.png", optimize=True)
        anydpi = res / "mipmap-anydpi-v26"
        anydpi.mkdir(parents=True, exist_ok=True)
        xml = '<?xml version="1.0" encoding="utf-8"?>\n<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android"><background android:drawable="@color/hasale_icon_background"/><foreground android:drawable="@mipmap/ic_launcher_foreground"/></adaptive-icon>\n'
        (anydpi / "ic_launcher.xml").write_text(xml, encoding="utf-8")
        (anydpi / "ic_launcher_round.xml").write_text(xml, encoding="utf-8")
        values = res / "values"
        values.mkdir(parents=True, exist_ok=True)
        (values / "hasale_icon.xml").write_text('<?xml version="1.0" encoding="utf-8"?>\n<resources><color name="hasale_icon_background">#FFFFFF</color></resources>\n', encoding="utf-8")
    if target in ("windows", "all"):
        out = ROOT / "assets" / "hasale.ico"
        out.parent.mkdir(parents=True, exist_ok=True)
        render(256).save(out, format="ICO", sizes=[(256,256),(128,128),(64,64),(48,48),(32,32),(16,16)])
    print(f"HASALE brand assets generated for {target}")

if __name__ == "__main__":
    main()
