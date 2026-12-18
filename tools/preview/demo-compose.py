"""Turns the raw demo recordings from demo.mjs into the README loop and the full demo videos.

  python3 tools/preview/demo-compose.py [--badge docs/app-store-badge.svg]

Reads tools/preview/out/demo/<lang>/raw.mp4 and marks.json. Writes:
  docs/demo.gif                         the README loop: one round, in an iPhone frame, no text
  tools/preview/out/demo/demo-en.mp4    the full video (1080 x 1920) with captions and an end card
  tools/preview/out/demo/demo-zh.mp4

Needs ffmpeg, Pillow, rsvg-convert (for the badge) and Noto Sans CJK.
"""
import argparse
import json
import os
import subprocess
import tempfile

from PIL import Image, ImageDraw, ImageFont

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '../..'))
DEMO = os.path.join(ROOT, 'tools/preview/out/demo')
BG = (255, 246, 234)
INK = (42, 31, 24)
FONT = ('/usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc', 3)
SCREEN = (880, 1912)  # raw recording size

CAPTIONS = {
    'en': [('home', 'Clean up your photos'), ('swipe', 'Swipe left to delete,\nright to keep'),
           ('review', 'Nothing is deleted\nuntil you confirm'), ('done', 'See the space you freed'),
           ('privacy', 'Never uploaded.\nThe code is open.'), ('unlock', '30 free a day,\nor pay once'),
           ('groups', 'Screenshots, long videos,\nthis month')],
    'zh': [('home', '整理照片，一張一張滑'), ('swipe', '左滑刪除，右滑留下'),
           ('review', '確認之前，什麼都不會刪'), ('done', '看見省下多少空間'),
           ('privacy', '照片不上傳，程式碼公開'), ('unlock', '每天免費 30 張，或一次買斷'),
           ('groups', '截圖、長影片、這個月，分組整理')],
}
END = {'en': ('PicCrush', 'Swipe Photo Cleaner'), 'zh': ('照片速配', '左滑刪除 右滑留下')}


def font(size):
    return ImageFont.truetype(FONT[0], size, index=FONT[1])


def run(*cmd):
    r = subprocess.run(cmd, stdout=subprocess.DEVNULL, stderr=subprocess.PIPE, text=True)
    if r.returncode:
        raise SystemExit(r.stderr[-1500:])


def bezel(canvas, sx, sy, sw, sh, pad, radius, bg):
    """An opaque layer with a rounded screen hole at (sx, sy, sw, sh) and a dark phone body around it."""
    img = Image.new('RGBA', canvas, bg + (255,))
    d = ImageDraw.Draw(img)
    d.rounded_rectangle((sx - pad + 6, sy - pad + 14, sx + sw + pad + 6, sy + sh + pad + 14), radius + pad, fill=(0, 0, 0, 40))
    d.rounded_rectangle((sx - pad, sy - pad, sx + sw + pad, sy + sh + pad), radius + pad, fill=(24, 20, 18, 255))
    hole = Image.new('L', canvas, 0)
    ImageDraw.Draw(hole).rounded_rectangle((sx, sy, sx + sw, sy + sh), radius, fill=255)
    img.putalpha(Image.composite(Image.new('L', canvas, 0), img.getchannel('A'), hole))
    return img


def caption(canvas, text, top, height):
    img = Image.new('RGBA', canvas, (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    f = font(64)
    box = d.multiline_textbbox((0, 0), text, font=f, spacing=18, align='center')
    w, h = box[2] - box[0], box[3] - box[1]
    d.multiline_text(((canvas[0] - w) / 2, top + (height - h) / 2 - box[1]), text, font=f, fill=INK, spacing=18, align='center')
    return img


def end_card(path, lang, badge_png):
    W, H = 1080, 1920
    img = Image.new('RGB', (W, H), BG)
    d = ImageDraw.Draw(img)
    icon = Image.open(os.path.join(ROOT, 'assets/icon.png')).convert('RGBA').resize((300, 300))
    mask = Image.new('L', (300, 300), 0)
    ImageDraw.Draw(mask).rounded_rectangle((0, 0, 300, 300), 68, fill=255)
    img.paste(icon, ((W - 300) // 2, 560), mask)
    name, sub = END[lang]
    for text, size, y in ((name, 96, 920), (sub, 56, 1050)):
        f = font(size)
        w = d.textlength(text, font=f)
        d.text(((W - w) / 2, y), text, font=f, fill=INK)
    b = Image.open(badge_png).convert('RGBA')
    img.paste(b, ((W - b.width) // 2, 1200), b)
    img.save(path)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--badge', default=os.path.join(ROOT, 'docs/app-store-badge.svg'))
    a = ap.parse_args()
    tmp = tempfile.mkdtemp()
    badge_png = os.path.join(tmp, 'badge.png')
    run('rsvg-convert', '-h', '150', a.badge, '-o', badge_png)

    # README loop: one round (home to the result), screen only inside a small phone frame
    m = json.load(open(os.path.join(DEMO, 'en/marks.json')))
    gw, gh = 288, 626
    canvas = (gw + 80, gh + 80)
    bezel(canvas, 40, 36, gw, gh, 12, 40, BG).save(os.path.join(tmp, 'gif-frame.png'))
    gif_mp4 = os.path.join(tmp, 'loop.mp4')
    run('ffmpeg', '-y', '-ss', str(m['home'] - 0.6), '-to', str(m['loopEnd']), '-i', os.path.join(DEMO, 'en/raw.mp4'),
        '-i', os.path.join(tmp, 'gif-frame.png'),
        '-filter_complex', f'color=c=0x{"%02x%02x%02x" % BG}:s={canvas[0]}x{canvas[1]}[bg];'
        f'[0:v]fps=10,scale={gw}:{gh}:flags=lanczos[s];[bg][s]overlay=40:36:shortest=1[v];[v][1:v]overlay=0:0',
        '-an', gif_mp4)
    gif = os.path.join(ROOT, 'docs/demo.gif')
    run('ffmpeg', '-y', '-i', gif_mp4, '-vf', 'split[a][b];[a]palettegen=max_colors=128:stats_mode=diff[p];[b][p]paletteuse=dither=bayer:bayer_scale=4:diff_mode=rectangle', gif)
    print('docs/demo.gif', os.path.getsize(gif) // 1024, 'KB')

    # Full videos: two parts (skip the taps that use up the free photos), captions, end card
    W, H = 1080, 1920
    sw, sh = 660, 1434
    sx, sy = (W - sw) // 2, 400
    frame = os.path.join(tmp, 'frame.png')
    bezel((W, H), sx, sy, sw, sh, 18, 64, BG).save(frame)
    for lang in ('en', 'zh'):
        m = json.load(open(os.path.join(DEMO, lang, 'marks.json')))
        raw = os.path.join(DEMO, lang, 'raw.mp4')
        parts = [(m['home'] - 0.6, m['privacyEnd']), (m['unlock'] - 0.3, m['end'])]
        # Where each mark lands on the cut timeline
        def at(t):
            off = 0
            for s, e in parts:
                if s <= t <= e:
                    return off + t - s
                off += e - s
            return None
        cut_len = sum(e - s for s, e in parts)
        caps = [(at(m[k]), t) for k, t in CAPTIONS[lang]]
        caps = [(max(0, t - (0.6 if i == 0 else 0)), txt) for i, (t, txt) in enumerate(caps)]
        inputs, chain = [], []
        for i, (start, txt) in enumerate(caps):
            p = os.path.join(tmp, f'{lang}-cap{i}.png')
            caption((W, H), txt, 110, 260).save(p)
            stop = caps[i + 1][0] if i + 1 < len(caps) else cut_len
            inputs += ['-i', p]
            chain.append((i + 2, start, stop))
        trims = ''.join(f'[0:v]trim={s}:{e},setpts=PTS-STARTPTS,fps=30[p{i}];' for i, (s, e) in enumerate(parts))
        fc = (trims + ''.join(f'[p{i}]' for i in range(len(parts))) + f'concat=n={len(parts)}:v=1:a=0,scale={sw}:{sh}:flags=lanczos[s];'
              f'color=c=0x{"%02x%02x%02x" % BG}:s={W}x{H}:r=30[bg];[bg][s]overlay={sx}:{sy}:shortest=1[a];[a][1:v]overlay=0:0[v0];')
        for j, (idx, s, e) in enumerate(chain):
            fc += f"[v{j}][{idx}:v]overlay=0:0:enable='between(t,{s:.2f},{e:.2f})'[v{j + 1}];"
        fc = fc.rstrip(';')
        body = os.path.join(tmp, f'{lang}-body.mp4')
        run('ffmpeg', '-y', '-i', raw, '-i', frame, *inputs, '-filter_complex', fc, '-map', f'[v{len(chain)}]',
            '-c:v', 'libx264', '-crf', '20', '-pix_fmt', 'yuv420p', '-r', '30', body)
        card = os.path.join(tmp, f'{lang}-end.png')
        end_card(card, lang, badge_png)
        endv = os.path.join(tmp, f'{lang}-end.mp4')
        run('ffmpeg', '-y', '-loop', '1', '-t', '2.5', '-i', card, '-vf', 'fps=30,format=yuv420p', '-c:v', 'libx264', '-crf', '20', endv)
        out = os.path.join(DEMO, f'demo-{lang}.mp4')
        run('ffmpeg', '-y', '-i', body, '-i', endv, '-filter_complex', '[0:v][1:v]concat=n=2:v=1:a=0[v]', '-map', '[v]',
            '-c:v', 'libx264', '-crf', '20', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', out)
        print(out, round(cut_len + 2.5, 1), 's', os.path.getsize(out) // 1024, 'KB')


if __name__ == '__main__':
    main()
