/*
 * 今日の運勢の画像（12星座ランキング）を、ブラウザの中で描く（投稿画面に画像を渡すため）
 *
 * 使い方（投稿するサイトのページで実行する）：
 *   このファイルの中身を実行したあと、
 *     const blob = await emiriCard(DATA, 1080, 1350);   // DATA は tools/sns/out/<日付>.json の中身
 *     emiriAttach(blob, document.querySelector('input[type=file]'));
 * 写真は使わず、星空と文字だけ。Windows の游明朝・游ゴシック（なければ明朝・ゴシック）で描く。
 */
(function () {
  const BG = "#07050c", GOLD = "#e7c568", TEXT = "#faf5ff", MUTED = "#c3b8cf", PANEL = "#1c1427";
  const SERIF = '"Yu Mincho","YuMincho","Hiragino Mincho ProN","Noto Serif JP","MS PMincho",serif';
  const SANS = '"Yu Gothic","YuGothic","Hiragino Sans","Meiryo","Noto Sans JP",sans-serif';

  function rnd(seed) {
    let h = 2166136261;
    for (const c of seed) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
    return () => { h = Math.imul(h ^ (h >>> 15), 2246822507); h = Math.imul(h ^ (h >>> 13), 3266489909); return ((h ^= h >>> 16) >>> 0) / 4294967296; };
  }

  function background(x, w, h, seed) {
    x.fillStyle = BG; x.fillRect(0, 0, w, h);
    let g = x.createRadialGradient(w * 0.85, h * 0.05, 0, w * 0.85, h * 0.05, w * 0.9);
    g.addColorStop(0, "#2a1747"); g.addColorStop(1, "rgba(7,5,12,0)");
    x.fillStyle = g; x.fillRect(0, 0, w, h);
    g = x.createRadialGradient(w * 0.05, h * 1, 0, w * 0.05, h * 1, w * 0.8);
    g.addColorStop(0, "#1a1230"); g.addColorStop(1, "rgba(7,5,12,0)");
    x.fillStyle = g; x.fillRect(0, 0, w, h);
    const r = rnd(seed);
    for (let i = 0; i < (w * h) / 4500; i++) {
      x.fillStyle = ["#ffffff", "#e9dcff", GOLD][Math.floor(r() * 3)];
      x.beginPath(); x.arc(r() * w, r() * h, [0.8, 1, 1, 1.4, 2][Math.floor(r() * 5)], 0, Math.PI * 2); x.fill();
    }
    const cx = w - 150, cy = 150, R = 70;
    x.save(); x.beginPath(); x.arc(cx, cy, R, 0, Math.PI * 2); x.clip();
    x.fillStyle = GOLD; x.fillRect(cx - R, cy - R, R * 2, R * 2);
    x.globalCompositeOperation = "destination-out";
    x.beginPath(); x.arc(cx + 34, cy - 16, R, 0, Math.PI * 2); x.fill();
    x.restore();
    x.strokeStyle = "#5b4470"; x.lineWidth = 3;
    roundRect(x, 30, 30, w - 60, h - 60, 36); x.stroke();
  }

  function roundRect(x, X, Y, W, H, r) {
    x.beginPath(); x.moveTo(X + r, Y); x.arcTo(X + W, Y, X + W, Y + H, r); x.arcTo(X + W, Y + H, X, Y + H, r);
    x.arcTo(X, Y + H, X, Y, r); x.arcTo(X, Y, X + W, Y, r); x.closePath();
  }

  function text(x, s, X, Y, size, fam, color, align) {
    x.font = `${fam === SERIF ? "700" : "400"} ${size}px ${fam}`;
    x.fillStyle = color; x.textAlign = align || "center"; x.textBaseline = "middle";
    x.fillText(s, X, Y);
  }

  window.emiriCard = async function (c, w, h) {
    const cv = document.createElement("canvas"); cv.width = w; cv.height = h;
    const x = cv.getContext("2d");
    background(x, w, h, c.iso);
    const s = w / 1080, mid = w / 2;
    let y = 130 * s;
    text(x, c.dateLabel, mid, y, 40 * s, SANS, MUTED);
    y += 105 * s; text(x, "今日の運勢", mid, y, 96 * s, SERIF, TEXT);
    y += 105 * s; text(x, "12星座ランキング", mid, y, 50 * s, SERIF, GOLD);
    y += 60 * s;
    const x0 = 90 * s, x1 = w - 90 * s;
    const rh = Math.min(76 * s, (h - y - 230 * s) / c.zodiac.length);
    for (const z of c.zodiac) {
      const top = z.rank <= 3, m = y + (rh - 8 * s) / 2;
      if (top) { x.fillStyle = PANEL; roundRect(x, x0, y, x1 - x0, rh - 8 * s, 16 * s); x.fill(); x.strokeStyle = "#8b6c32"; x.lineWidth = 2; x.stroke(); }
      text(x, z.rank + "位", x0 + 26 * s, m, (top ? 40 : 32) * s, SERIF, top ? GOLD : MUTED, "left");
      text(x, z.name, x0 + 150 * s, m, (top ? 42 : 34) * s, SERIF, TEXT, "left");
      text(x, z.keyword, x1 - 26 * s, m, (top ? 28 : 24) * s, SANS, top ? GOLD : MUTED, "right");
      y += rh;
    }
    const fy = h - 170 * s;
    text(x, "全星座のアドバイスはプロフィールのリンクから", mid, fy, 30 * s, SANS, TEXT);
    text(x, "えみり｜emiri-uranai.com", mid, fy + 60 * s, 38 * s, SERIF, GOLD);
    text(x, "※占いは楽しみのひとつとしてどうぞ", mid, h - 66 * s, 22 * s, SANS, MUTED);
    return new Promise((r) => cv.toBlob(r, "image/jpeg", 0.92));
  };

  window.emiriAttach = function (blob, input, name) {
    const dt = new DataTransfer();
    dt.items.add(new File([blob], name || "emiri.jpg", { type: "image/jpeg" }));
    input.files = dt.files;
    input.dispatchEvent(new Event("change", { bubbles: true }));
  };
})();
