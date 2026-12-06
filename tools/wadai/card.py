#!/usr/bin/env python3
"""話題の人の運勢：Instagram（1080×1350）と Pinterest（1000×1500）の画像を作る

  python3 tools/wadai/card.py

  tools/wadai/out/card-<id>.json（generate.mjs が作る）を読み、
  tools/wadai/out/cards/<id>-insta.png と <id>-pin.png を書き出す。
  実在の人物を扱うので、写真や似顔絵は使わない（文字と星空だけ）。
  日本語フォント：Noto Serif/Sans CJK（Linux）か、游明朝・游ゴシック・メイリオ（Windows）。
"""
import json
import random
from pathlib import Path

from PIL import Image, ImageDraw, ImageFilter, ImageFont

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / "tools/wadai/out"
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


def wrap(text, f, max_w):
    lines, cur = [], ""
    for ch in text:
        if f.getlength(cur + ch) > max_w and cur and ch not in "。、」）！？":
            lines.append(cur)
            cur = ch
        else:
            cur += ch
    if cur:
        lines.append(cur)
    return lines


def card(c, w, h):
    img = background(w, h, c["name"])
    d = ImageDraw.Draw(img)
    s = w / 1080
    y = int(120 * s)
    center(d, y, "話題の人を占う", font(SANS, int(40 * s)), MUTED, w)
    y += int(76 * s)
    fn = fit(c["name"] + "さん", SERIF, int(108 * s), w - int(160 * s))
    center(d, y, c["name"] + "さん", fn, TEXT, w)
    y += fn.size + int(28 * s)
    center(d, y, f'{c["year"]}年の運勢', font(SERIF, int(64 * s)), GOLD, w)
    y += int(105 * s)
    b = c["birth"]
    center(d, y, f'{b["year"]}年{b["month"]}月{b["day"]}日生まれ・{c["sign"]}', font(SANS, int(34 * s)), MUTED, w)
    y += int(70 * s)

    def panel(y, label, theme, text):
        x0, x1 = int(90 * s), w - int(90 * s)
        ft, fx = font(SERIF, int(54 * s)), font(SANS, int(30 * s))
        lines = wrap(text, fx, x1 - x0 - int(60 * s))[:3]
        ph = int(28 * s) + int(40 * s) + ft.size + int(16 * s) + len(lines) * int(44 * s) + int(24 * s)
        d.rounded_rectangle((x0, y, x1, y + ph), radius=int(28 * s), fill=PANEL, outline="#443253", width=2)
        yy = y + int(26 * s)
        d.text((x0 + int(30 * s), yy), label, font=font(SANS, int(28 * s)), fill=MUTED)
        yy += int(40 * s)
        d.text((x0 + int(30 * s), yy), "「" + theme + "」", font=ft, fill=GOLD)
        yy += ft.size + int(16 * s)
        for ln in lines:
            d.text((x0 + int(30 * s), yy), ln, font=fx, fill=TEXT)
            yy += int(44 * s)
        return y + ph + int(22 * s)

    y = panel(y, f'九星気学（本命星：{c["honmei"]}）', c["palaceTheme"], c["palaceText"])
    y = panel(y, f'数秘術（パーソナルイヤー{c["personalYear"]}）', c["personalYearTheme"], c["personalYearText"])
    y += int(6 * s)
    center(d, y, f'ラッキーカラー：{c["luckyColor"]}', font(SANS, int(34 * s)), GOLD, w)
    fy = h - int(170 * s)
    center(d, fy, "あなたの運勢も無料で占える", font(SANS, int(32 * s)), TEXT, w)
    center(d, fy + int(52 * s), "えみり｜emiri-uranai.com", font(SERIF, int(38 * s)), GOLD, w)
    center(d, h - int(62 * s), "※占いは楽しみのひとつとしてどうぞ。ご本人・所属事務所とは関係ありません。", font(SANS, int(20 * s)), MUTED, w)
    return img


def main():
    (OUT / "cards").mkdir(parents=True, exist_ok=True)
    n = 0
    for f in sorted(OUT.glob("card-*.json")):
        c = json.loads(f.read_text(encoding="utf-8"))
        key = f.stem[len("card-"):]
        card(c, 1080, 1350).save(OUT / "cards" / f"{key}-insta.png")
        card(c, 1000, 1500).save(OUT / "cards" / f"{key}-pin.png")
        n += 1
    print(f"画像を {n} 人分作りました：tools/wadai/out/cards/")


if __name__ == "__main__":
    main()
