#!/usr/bin/env python3
"""App icon: drawn as SVG, rendered to PNG with headless Chrome.

  python3 tools/make_icon.py candidates            # candidate icons and a comparison sheet, written to --out
  python3 tools/make_icon.py final --pick A1       # writes every size into assets/
"""
import argparse
import pathlib
import subprocess
import tempfile

ROOT = pathlib.Path(__file__).resolve().parent.parent
# Same palette as src/theme.ts
BG, INK, CORAL, MINT, YELLOW, SKY, WHITE, LIME = "#FFF6EA", "#2B2118", "#FF6B57", "#3CCB8F", "#FFD24A", "#8FD9FF", "#FFFFFF", "#B9F0A8"
W = 26  # outline width


def photo(x, y, w, h, rot, r=56):
    """A photo card: white frame, sky, sun and two hills, clipped to the card"""
    cid = f"c{x}{y}{rot}".replace("-", "m").replace(".", "")
    ix, iy, iw, ih = x + 34, y + 34, w - 68, h - 68
    scene = (f'<rect x="{ix}" y="{iy}" width="{iw}" height="{ih}" fill="{SKY}"/>'
             f'<circle cx="{ix + iw * 0.72}" cy="{iy + ih * 0.3}" r="{iw * 0.12}" fill="{YELLOW}" stroke="{INK}" stroke-width="{W * 0.7}"/>'
             f'<path d="M {ix - 20} {iy + ih * 0.78} L {ix + iw * 0.3} {iy + ih * 0.45} L {ix + iw * 0.62} {iy + ih * 0.8} Z" fill="{MINT}" stroke="{INK}" stroke-width="{W * 0.7}" stroke-linejoin="round"/>'
             f'<path d="M {ix + iw * 0.38} {iy + ih * 0.85} L {ix + iw * 0.68} {iy + ih * 0.56} L {ix + iw + 20} {iy + ih * 0.9} Z" fill="{LIME}" stroke="{INK}" stroke-width="{W * 0.7}" stroke-linejoin="round"/>'
             f'<rect x="{ix - 20}" y="{iy + ih * 0.84}" width="{iw + 40}" height="{ih}" fill="{MINT}"/>')
    card = f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="{r}" fill="{WHITE}" stroke="{INK}" stroke-width="{W}"/>'
    inner = (f'<clipPath id="{cid}"><rect x="{ix}" y="{iy}" width="{iw}" height="{ih}" rx="{r * 0.5}"/></clipPath>'
             f'<g clip-path="url(#{cid})">{scene}</g>'
             f'<rect x="{ix}" y="{iy}" width="{iw}" height="{ih}" rx="{r * 0.5}" fill="none" stroke="{INK}" stroke-width="{W * 0.7}"/>')
    sh = f'<rect x="{x + 22}" y="{y + 22}" width="{w}" height="{h}" rx="{r}" fill="{INK}"/>'
    return f'<g transform="rotate({rot} {x + w / 2} {y + h / 2})">{sh}{card}{inner}</g>'


def round_button(cx, cy, r, color, mark):
    if mark == "x":
        d = r * 0.38
        glyph = f'<path d="M {cx - d} {cy - d} L {cx + d} {cy + d} M {cx + d} {cy - d} L {cx - d} {cy + d}" stroke="{WHITE}" stroke-width="{r * 0.22}" stroke-linecap="round"/>'
    elif mark == "check":
        glyph = f'<path d="M {cx - r * 0.42} {cy + r * 0.02} L {cx - r * 0.1} {cy + r * 0.34} L {cx + r * 0.44} {cy - r * 0.3}" fill="none" stroke="{WHITE}" stroke-width="{r * 0.22}" stroke-linecap="round" stroke-linejoin="round"/>'
    else:  # heart
        s = r * 0.62
        glyph = (f'<path d="M {cx} {cy + s * 0.75} C {cx - s * 1.3} {cy - s * 0.1}, {cx - s * 0.7} {cy - s * 1.05}, {cx} {cy - s * 0.4}'
                 f' C {cx + s * 0.7} {cy - s * 1.05}, {cx + s * 1.3} {cy - s * 0.1}, {cx} {cy + s * 0.75} Z" fill="{WHITE}"/>')
    return (f'<circle cx="{cx + 16}" cy="{cy + 16}" r="{r}" fill="{INK}"/>'
            f'<circle cx="{cx}" cy="{cy}" r="{r}" fill="{color}" stroke="{INK}" stroke-width="{W}"/>{glyph}')


def sticker(cx, cy, text_w, rot, color, label):
    """The coral 'delete' sticker from the swipe screen, shown as an X so it reads in any language"""
    h = 150
    x, y = cx - text_w / 2, cy - h / 2
    d = 34
    return (f'<g transform="rotate({rot} {cx} {cy})">'
            f'<rect x="{x + 14}" y="{y + 14}" width="{text_w}" height="{h}" rx="40" fill="{INK}"/>'
            f'<rect x="{x}" y="{y}" width="{text_w}" height="{h}" rx="40" fill="{color}" stroke="{INK}" stroke-width="{W}"/>'
            + (f'<path d="M {cx - d} {cy - d} L {cx + d} {cy + d} M {cx + d} {cy - d} L {cx - d} {cy + d}" stroke="{WHITE}" stroke-width="30" stroke-linecap="round"/>' if label == "x" else
               f'<path d="M {cx - 44} {cy + 2} L {cx - 12} {cy + 34} L {cx + 46} {cy - 30}" fill="none" stroke="{WHITE}" stroke-width="30" stroke-linecap="round" stroke-linejoin="round"/>')
            + '</g>')


def a1(bg=True):
    """A photo card tilted left mid-swipe, a second card behind it, coral X sticker"""
    b = f'<rect width="1024" height="1024" fill="{BG}"/>' if bg else ""
    return (b + photo(300, 230, 470, 560, 8)
            + photo(220, 200, 500, 600, -12)
            + sticker(640, 290, 230, 14, CORAL, "x"))


def a2(bg=True):
    """One straight photo card with the two swipe buttons underneath"""
    b = f'<rect width="1024" height="1024" fill="{BG}"/>' if bg else ""
    return (b + photo(232, 150, 560, 540, -4)
            + round_button(330, 790, 120, CORAL, "x")
            + round_button(694, 790, 120, MINT, "check"))


def b1(bg=True):
    """Yellow background (the 'keep going' card colour), card tilted, mint heart button: the dating-app feel"""
    b = f'<rect width="1024" height="1024" fill="{YELLOW}"/>' if bg else ""
    return (b + photo(232, 170, 540, 620, -9)
            + round_button(745, 760, 135, CORAL, "heart"))


def b2(bg=True):
    """Two cards split left and right: one coral-tinted going away, one mint staying"""
    b = f'<rect width="1024" height="1024" fill="{BG}"/>' if bg else ""
    return (b + photo(110, 250, 420, 520, -16)
            + photo(494, 230, 420, 520, 12)
            + sticker(300, 250, 190, -18, CORAL, "x")
            + sticker(730, 230, 190, 14, MINT, "check"))


DESIGNS = {"A1": a1, "A2": a2, "B1": b1, "B2": b2}


def svg(inner, size=1024):
    return f'<svg xmlns="http://www.w3.org/2000/svg" width="{size}" height="{size}" viewBox="0 0 1024 1024">{inner}</svg>'


def shoot_html(html, png, w, h, transparent=False):
    with tempfile.TemporaryDirectory() as tmp:
        f = pathlib.Path(tmp) / "i.html"
        f.write_text(html, encoding="utf-8")
        args = ["google-chrome", "--headless=new", "--disable-gpu", "--hide-scrollbars", "--no-first-run",
                "--force-device-scale-factor=1", f"--window-size={w},{h}", f"--screenshot={png}"]
        if transparent:
            args.append("--default-background-color=00000000")
        subprocess.run([*args, f.as_uri()], capture_output=True, timeout=120, check=True)


def shoot(inner, png, size=1024, transparent=False):
    bgcss = "transparent" if transparent else BG
    shoot_html(f'<!doctype html><html><body style="margin:0;background:{bgcss}">{svg(inner, size)}</body></html>', png, size, size, transparent)


def sheet(out):
    """All candidates side by side, big and at home-screen size, with the iOS rounded mask"""
    cells = ""
    for k, fn in DESIGNS.items():
        big = svg(fn(), 300).replace("<svg ", '<svg style="border-radius:66px;display:block" ')
        small = svg(fn(), 60).replace("<svg ", '<svg style="border-radius:13px;display:block" ')
        cells += (f'<div style="display:flex;flex-direction:column;align-items:center;gap:18px">{big}'
                  f'<div style="display:flex;gap:14px;align-items:center">{small}<span style="font:600 13px sans-serif;color:#fff">PicCrush</span></div>'
                  f'<div style="font:700 28px sans-serif;color:#fff">{k}</div></div>')
    html = (f'<!doctype html><html><body style="margin:0;background:#3a3a46;display:flex;gap:40px;padding:40px;'
            f'box-sizing:border-box;width:1440px;height:520px">{cells}</body></html>')
    shoot_html(html, out / "sheet.png", 1440, 520)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("mode", choices=["candidates", "final"])
    ap.add_argument("--pick", choices=list(DESIGNS))
    ap.add_argument("--out", type=pathlib.Path, default=ROOT / "build" / "icons")
    a = ap.parse_args()
    if a.mode == "candidates":
        a.out.mkdir(parents=True, exist_ok=True)
        for k, fn in DESIGNS.items():
            shoot(fn(), a.out / f"{k}.png")
        sheet(a.out)
        print("done:", a.out)
        return
    fn = DESIGNS[a.pick]
    assets = ROOT / "assets"
    shoot(fn(), assets / "icon.png")
    shoot(fn(), assets / "favicon.png", size=48)
    shoot(fn(bg=False), assets / "splash-icon.png", transparent=True)
    # Android adaptive icon: keep the content inside the middle 66% safe zone
    shoot(f'<g transform="translate(174 174) scale(0.66)">{fn(bg=False)}</g>', assets / "android-icon-foreground.png", transparent=True)
    shoot(f'<rect width="1024" height="1024" fill="{BG}"/>', assets / "android-icon-background.png")
    print("assets updated")


if __name__ == "__main__":
    main()
