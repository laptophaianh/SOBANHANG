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
    scale = 2
    n = size * scale
    im = Image.new("RGBA", (n, n), (0, 0, 0, 0))
    pix = im.load()
    for y in range(n):
        for x in range(n):
            t = (x + y) / (2 * (n - 1))
            pix[x, y] = (int(18*(1-t)+6*t), int(200*(1-t)+48*t), int(244*(1-t)+174*t), 255)
    mask = Image.new("L", (n,n), 0)
    ImageDraw.Draw(mask).rounded_rectangle((0,0,n-1,n-1), radius=int(n*.18), fill=255)
    im.putalpha(mask)
    d = ImageDraw.Draw(im)
    # Clean white shopping bag and handle.
    d.rounded_rectangle((int(n*.17),int(n*.34),int(n*.83),int(n*.72)), radius=int(n*.055), fill=(248,251,255,255))
    d.arc((int(n*.34),int(n*.13),int(n*.66),int(n*.43)), 180, 360, fill=(255,255,255,255), width=int(n*.038))
    d.line([(int(n*.34),int(n*.28)),(int(n*.34),int(n*.35))], fill=(255,255,255,255), width=int(n*.038))
    d.line([(int(n*.66),int(n*.28)),(int(n*.66),int(n*.35))], fill=(255,255,255,255), width=int(n*.038))
    # Single warm rising stroke across the bag.
    d.polygon([(int(n*.20),int(n*.69)),(int(n*.42),int(n*.61)),(int(n*.62),int(n*.49)),(int(n*.81),int(n*.38)),(int(n*.72),int(n*.51)),(int(n*.52),int(n*.64)),(int(n*.31),int(n*.70))], fill=(255,174,0,255))
    # Brand wordmark, deliberately large and uncluttered.
    f = font(int(n*.125))
    a, b = "HA", "SALE"
    box_a = d.textbbox((0,0), a, font=f)
    box_b = d.textbbox((0,0), b, font=f)
    wa, wb = box_a[2]-box_a[0], box_b[2]-box_b[0]
    gap = int(n*.004)
    x0 = (n-wa-wb-gap)//2
    y0 = int(n*.78)
    d.text((x0,y0), a, font=f, fill=(255,255,255,255), stroke_width=0)
    d.text((x0+wa+gap,y0), b, font=f, fill=(255,190,18,255), stroke_width=0)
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
