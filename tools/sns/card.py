#!/usr/bin/env python3
"""今日の運勢の画像（12星座ランキング）を作る

  python3 tools/sns/card.py [日付]

  tools/sns/out/<日付>.json（generate.mjs が作る）を読み、
  tools/sns/out/cards/<日付>-insta.png（1080×1350）と <日付>-pin.png（1000×1500）を書き出す。
  日付を省略すると、out/ の中でいちばん新しい日付。
"""
import json
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from cardlib import background, font, center, SERIF, SANS, GOLD, TEXT, MUTED, PANEL  # noqa: E402

OUT = Path(__file__).resolve().parent / "out"


def card(c, w, h):
    img = background(w, h, c["iso"])
    from PIL import ImageDraw
    d = ImageDraw.Draw(img)
    s = w / 1080
    y = int(110 * s)
    center(d, y, c["dateLabel"], font(SANS, int(40 * s)), MUTED, w)
    y += int(64 * s)
    center(d, y, "今日の運勢", font(SERIF, int(96 * s)), TEXT, w)
    y += int(122 * s)
    center(d, y, "12星座ランキング", font(SERIF, int(50 * s)), GOLD, w)
    y += int(90 * s)
    x0, x1 = int(90 * s), w - int(90 * s)
    rows = c["zodiac"]
    avail = h - y - int(230 * s)
    rh = min(int(76 * s), avail // len(rows))
    for z in rows:
        top = z["rank"] <= 3
        if top:
            d.rounded_rectangle((x0, y, x1, y + rh - int(8 * s)), radius=int(16 * s), fill=PANEL, outline="#8b6c32", width=2)
        fr = font(SERIF, int((40 if top else 32) * s))
        fn = font(SERIF, int((42 if top else 34) * s))
        fk = font(SANS, int((28 if top else 24) * s))
        mid = y + (rh - int(8 * s)) / 2
        label = f'{z["rank"]}位'
        d.text((x0 + int(26 * s), mid), label, font=fr, fill=GOLD if top else MUTED, anchor="lm")
        d.text((x0 + int(150 * s), mid), z["name"], font=fn, fill=TEXT, anchor="lm")
        kw = z["keyword"]
        d.text((x1 - int(26 * s), mid), kw, font=fk, fill=GOLD if top else MUTED, anchor="rm")
        y += rh
    fy = h - int(190 * s)
    center(d, fy, "全星座のアドバイスはプロフィールのリンクから", font(SANS, int(30 * s)), TEXT, w)
    center(d, fy + int(50 * s), "えみり｜emiri-uranai.com", font(SERIF, int(38 * s)), GOLD, w)
    center(d, h - int(66 * s), "※占いは楽しみのひとつとしてどうぞ", font(SANS, int(22 * s)), MUTED, w)
    return img


def main():
    files = sorted(OUT.glob("????-??-??.json"))
    if len(sys.argv) > 1:
        files = [OUT / f"{sys.argv[1]}.json"]
    if not files:
        raise SystemExit("先に node tools/sns/generate.mjs を実行してください")
    f = files[-1]
    c = json.loads(f.read_text(encoding="utf-8"))
    (OUT / "cards").mkdir(parents=True, exist_ok=True)
    card(c, 1080, 1350).save(OUT / "cards" / f'{c["iso"]}-insta.png')
    card(c, 1000, 1500).save(OUT / "cards" / f'{c["iso"]}-pin.png')
    print(f'画像を作りました：tools/sns/out/cards/{c["iso"]}-insta.png ／ -pin.png')


if __name__ == "__main__":
    main()
