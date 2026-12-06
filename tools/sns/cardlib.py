"""SNS画像の共通部品（星空の背景・日本語フォント）"""
import json
import random
from pathlib import Path

from PIL import Image, ImageDraw, ImageFilter, ImageFont

ROOT = Path(__file__).resolve().parents[2]

BG, GOLD, TEXT, MUTED, PANEL = "#07050c", "#e7c568", "#faf5ff", "#c3b8cf", "#1c1427"

SERIF = ["/usr/share/fonts/opentype/noto/NotoSerifCJK-Bold.ttc", "C:/Windows/Fonts/YuMinchoB.ttc", "C:/Windows/Fonts/yumindb.ttf", "C:/Windows/Fonts/msmincho.ttc"]
SANS = ["/usr/share/fonts/opentype/noto/NotoSansCJK-Regular.ttc", "C:/Windows/Fonts/YuGothM.ttc", "C:/Windows/Fonts/meiryo.ttc", "C:/Windows/Fonts/msgothic.ttc"]


def font(cands, size):
    for p in cands:
        if Path(p).exists():
            return ImageFont.truetype(p, size, index=0)  # Noto の index 0 = 日本語
    raise SystemExit("日本語フォントが見つかりません: " + ", ".join(cands))


def fit(text, cands, size, max_w):
    while size > 24:
        f = font(cands, size)
        if f.getlength(text) <= max_w:
            return f
        size -= 4
    return font(cands, size)


def background(w, h, seed):
    img = Image.new("RGB", (w, h), BG)
    glow = Image.new("RGB", (w, h), BG)
    g = ImageDraw.Draw(glow)
    g.ellipse((w * 0.35, -h * 0.25, w * 1.4, h * 0.45), fill="#2a1747")
    g.ellipse((-w * 0.5, h * 0.6, w * 0.6, h * 1.4), fill="#1a1230")
    img = Image.blend(img, glow.filter(ImageFilter.GaussianBlur(160)), 1)
    d = ImageDraw.Draw(img)
    rnd = random.Random(seed)
    for _ in range(int(w * h / 4500)):
        x, y, r = rnd.uniform(0, w), rnd.uniform(0, h), rnd.choice([0.8, 1, 1, 1.4, 2])
        d.ellipse((x - r, y - r, x + r, y + r), fill=rnd.choice(["#ffffff", "#e9dcff", GOLD]))
    cx, cy, R = w - 150, 150, 70
    moon = Image.new("L", (w, h), 0)
    m = ImageDraw.Draw(moon)
    m.ellipse((cx - R, cy - R, cx + R, cy + R), fill=255)
    m.ellipse((cx - R + 34, cy - R - 16, cx + R + 34, cy + R - 16), fill=0)
    img.paste(Image.new("RGB", (w, h), GOLD), (0, 0), moon.filter(ImageFilter.GaussianBlur(0.8)))
    d.rounded_rectangle((30, 30, w - 30, h - 30), radius=36, outline="#5b4470", width=3)
    return img


def center(d, y, text, f, fill, w):
    d.text(((w - f.getlength(text)) / 2, y), text, font=f, fill=fill)


