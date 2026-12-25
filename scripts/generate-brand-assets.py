from pathlib import Path
import argparse
import math
from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parents[1]

def font(size):
    candidates = [
        "C:/Windows/Fonts/arialbd.ttf",
        "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf",
        "/usr/share/fonts/truetype/liberation2/LiberationSans-Bold.ttf",
    ]
    for item in candidates:
        try:
            return ImageFont.truetype(item, size)
        except OSError:
            pass
    return ImageFont.load_default()

def render(size):
    # Render at 4x resolution for crisp edges at launcher/taskbar sizes.
    scale = 4
    n = size * scale
    im = Image.new("RGBA", (n, n), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    # Deep blue premium gradient with a restrained cyan highlight.
    px = im.load()
    for y in range(n):
        for x in range(n):
            t = (x + y) / (2 * (n - 1))
            px[x, y] = (
                int(18 * (1-t) + 5 * t),
                int(142 * (1-t) + 65 * t),
                int(238 * (1-t) + 174 * t),
                255
            )
    # Rounded-square app tile.
    mask = Image.new("L", (n, n), 0)
    ImageDraw.Draw(mask).rounded_rectangle((0, 0, n-1, n-1), radius=int(n*.22), fill=255)
    im.putalpha(mask)
    d = ImageDraw.Draw(im)
    # Soft top sheen, clipped by the rounded tile.
    sheen = Image.new("RGBA", (n, n), (0,0,0,0))
    sd = ImageDraw.Draw(sheen)
    sd.ellipse((-int(n*.18), -int(n*.42), int(n*1.18), int(n*.55)), fill=(255,255,255,24))
    im = Image.alpha_composite(im, sheen)
    d = ImageDraw.Draw(im)
    # Minimal shopping bag silhouette.
    bag = (int(n*.22), int(n*.28), int(n*.78), int(n*.76))
    d.rounded_rectangle(bag, radius=int(n*.085), fill=(247,251,255,255))
    # Handle with generous stroke width.
    d.arc((int(n*.36), int(n*.12), int(n*.64), int(n*.43)), 180, 360,
          fill=(247,251,255,255), width=max(5,int(n*.055)))
    # HASALE monogram: blue H cutout plus gold ascending accent.
    bx = int(n*.36); by = int(n*.40); bw = int(n*.28); bh = int(n*.22)
    stroke = max(6, int(n*.045))
    d.rounded_rectangle((bx, by, bx+stroke, by+bh), radius=stroke//2, fill=(18,105,205,255))
    d.rounded_rectangle((bx+bw-stroke, by, bx+bw, by+bh), radius=stroke//2, fill=(18,105,205,255))
    d.rounded_rectangle((bx, by+bh//2-stroke//2, bx+bw, by+bh//2+stroke//2),
                        radius=stroke//2, fill=(18,105,205,255))
    d.line([(int(n*.25),int(n*.69)),(int(n*.43),int(n*.62)),
            (int(n*.59),int(n*.53)),(int(n*.75),int(n*.43))],
           fill=(255,177,22,255), width=max(7,int(n*.055)), joint="curve")
    # Crisp downsampled mark; wordmark is displayed beside the icon in the UI.
    return im.resize((size,size), Image.Resampling.LANCZOS)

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
        render(432).save(folder / "ic_launcher_foreground.png", optimize=True)
        anydpi = res / "mipmap-anydpi-v26"
        anydpi.mkdir(parents=True, exist_ok=True)
        xml = '<?xml version="1.0" encoding="utf-8"?>\n<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android"><background android:drawable="@color/hasale_icon_background"/><foreground android:drawable="@mipmap/ic_launcher_foreground"/></adaptive-icon>\n'
        (anydpi / "ic_launcher.xml").write_text(xml, encoding="utf-8")
        (anydpi / "ic_launcher_round.xml").write_text(xml, encoding="utf-8")
        values = res / "values"
        values.mkdir(parents=True, exist_ok=True)
        (values / "hasale_icon.xml").write_text('<?xml version="1.0" encoding="utf-8"?>\n<resources><color name="hasale_icon_background">#0879EE</color></resources>\n', encoding="utf-8")
    if target in ("windows","all"):
        out = ROOT / "assets" / "hasale.ico"
        out.parent.mkdir(parents=True, exist_ok=True)
        render(256).save(out, format="ICO", sizes=[(256,256),(128,128),(64,64),(48,48),(32,32),(16,16)])
    print(f"HASALE assets generated for {target}")

if __name__ == "__main__":
    main()
