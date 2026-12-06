/*
 * 話題の人の運勢：ページと投稿文を作る
 *
 *   node tools/wadai/generate.mjs
 *
 * 入力：tools/wadai/people.json（fetch-trends.mjs --pick で追加。手で追加してもよい）
 * 出力：
 *   wadai/<id>/index.html     1人ずつのページ（id は Wikidata のID を小文字にしたもの。例 q123456）
 *   wadai/index.html          一覧
 *   tools/wadai/out/posts-<id>.md   X・Threads・Instagram・Pinterest の投稿文（サイトには公開されない）
 * 画像（Instagram・Pinterest用）は python3 tools/wadai/card.py で作る。
 *
 * 占う年：10月〜12月は翌年、1月〜9月はその年（WADAI_YEAR で上書きできる）。
 * 実在の人物を扱うため、写真は使わない・前向きな文章だけ・生年月日の出どころと「娯楽です」を必ず書く。
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { readYear } from "./fortune.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
const DIR = path.join(ROOT, "tools/wadai");
const BASE = JSON.parse(fs.readFileSync(path.join(ROOT, "site.config.json"), "utf8")).baseUrl.replace(/\/+$/, "");
const people = JSON.parse(fs.readFileSync(path.join(DIR, "people.json"), "utf8"));

const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const pad2 = (n) => (n < 10 ? "0" : "") + n;
const jst = new Date(Date.now() + 9 * 3600e3);
export const YEAR = Number(process.env.WADAI_YEAR) || (jst.getUTCMonth() + 1 >= 10 ? jst.getUTCFullYear() + 1 : jst.getUTCFullYear());
const slug = (p) => p.id.toLowerCase();
const url = (p) => `${BASE}/wadai/${slug(p)}/`;
const birthLabel = (b) => `${b.year}年${b.month}月${b.day}日`;

const TEMPLATE = fs.readFileSync(path.join(ROOT, "learn/suhijutsu/index.html"), "utf8");
const FOOT = TEMPLATE.slice(TEMPLATE.indexOf("<footer"));
function head(rel, title, desc, ogTitle, ogDesc, depth) {
  let h = TEMPLATE.slice(0, TEMPLATE.indexOf("<main"));
  h = h.replace(/<title>.*?<\/title>/, `<title>${esc(title)}</title>`)
    .replace(/<meta name="description" content=".*?">/, `<meta name="description" content="${esc(desc)}">`)
    .replace(/https:\/\/emiri-uranai\.com\/learn\/suhijutsu\//g, `https://emiri-uranai.com/${rel}`)
    .replace(/<meta property="og:title" content=".*?">/, `<meta property="og:title" content="${esc(ogTitle)}">`)
    .replace(/<meta property="og:description" content=".*?">/, `<meta property="og:description" content="${esc(ogDesc)}">`)
    .replace('<li><a href="../../learn/" aria-current="page">占いを知る</a></li>', '<li><a href="../../learn/">占いを知る</a></li>')
    .replace('<link rel="stylesheet" href="../../assets/css/common.css">', '<link rel="stylesheet" href="../../assets/css/common.css">\n<link rel="stylesheet" href="../../assets/css/wadai.css">');
  if (depth === 1) h = h.replace(/"\.\.\/\.\.\//g, '"../');
  return h;
}
const foot = (depth) => (depth === 1 ? FOOT.replace(/"\.\.\/\.\.\//g, '"../') : FOOT);

const NOTE = "占いは楽しみのひとつとしてお読みください。生年月日は公開されている情報（ウィキペディアなど）をもとにしています。ご本人・所属事務所とは関係ありません。";

function personPage(p, others) {
  const r = readYear(p.birth, YEAR);
  const b = r.birth;
  const rel = `wadai/${slug(p)}/`;
  const title = `${p.name}の${YEAR}年の運勢を占う｜九星気学・数秘術｜えみり`;
  const desc = `${p.name}さん（${birthLabel(b)}生まれ・${r.sign}）の${YEAR}年の運勢を、九星気学と数秘術で占います。${r.headline}。本命星は${r.honmei}、${YEAR}年のパーソナルイヤーは${r.personalYear}です。`;
  const more = others.filter((o) => o.id !== p.id).slice(0, 6);
  const body = `<main id="main" class="wrap-narrow">
  <nav class="breadcrumb" aria-label="パンくずリスト">
    <ol>
      <li><a href="../../">えみり</a></li>
      <li><a href="../">話題の人の運勢</a></li>
      <li aria-current="page">${esc(p.name)}</li>
    </ol>
  </nav>

  <section class="hero">
    <p class="eyebrow">${YEAR} FORTUNE</p>
    <h1>${esc(p.name)}の${YEAR}年の運勢</h1>
    <p class="wd-headline">${esc(r.headline)}</p>
    <p>${esc(p.name)}さんの${YEAR}年を、生年月日から九星気学と数秘術で読み解きました。</p>
  </section>

  <section class="card prose" aria-labelledby="wd-profile-title">
    <p class="eyebrow">PROFILE</p>
    <h2 id="wd-profile-title">${esc(p.name)}さんの占いプロフィール</h2>
    <dl class="learn-dl">
      <div><dt>生年月日</dt><dd>${birthLabel(b)}</dd></div>
      <div><dt>星座</dt><dd>${r.sign}（${esc(r.signKeyword)}）</dd></div>
      <div><dt>九星気学の本命星</dt><dd>${r.honmei}</dd></div>
      <div><dt>数秘術のライフパス</dt><dd>${r.lifePath}${r.lifePathTheme ? `（${esc(r.lifePathTheme)}）` : ""}</dd></div>
    </dl>
  </section>

  <section class="card prose" aria-labelledby="wd-year-title">
    <p class="eyebrow">${YEAR}</p>
    <h2 id="wd-year-title">${YEAR}年の運勢</h2>
    <h3>九星気学：「${esc(r.palaceTheme)}」の年</h3>
    <p>${YEAR}年の年盤で、本命星の${r.honmei}は${r.palaceName}に入ります。${esc(r.palaceText)}</p>
    <p class="wd-small">九星気学の1年は立春（${YEAR}年2月4日ごろ）から始まります。</p>
    <h3>数秘術：パーソナルイヤー${r.personalYear}「${esc(r.personalYearTheme)}」</h3>
    <p>${esc(r.personalYearText)}</p>
    <h3>まとめ</h3>
    <p>${esc(p.name)}さんの${YEAR}年は、九星気学の「${esc(r.palaceTheme)}」と、数秘術の「${esc(r.personalYearTheme)}」が重なる1年。ラッキーカラーは本命星の色の<strong>${r.luckyColor}</strong>です。</p>
  </section>

  <section class="card prose wd-cta" aria-labelledby="wd-cta-title">
    <p class="eyebrow">YOUR FORTUNE</p>
    <h2 id="wd-cta-title">あなたの${YEAR}年の運勢は？</h2>
    <p>生年月日を入れるだけで、あなたの運勢も無料で占えます。</p>
    <ul class="wd-links">
      <li><a class="btn" href="../../kyusei/">九星気学で占う</a></li>
      <li><a class="btn" href="../../suhijutsu/">数秘術で占う</a></li>
      <li><a href="../../tanjobi/${pad2(b.month)}-${pad2(b.day)}/">${b.month}月${b.day}日生まれの性格（${esc(p.name)}さんと同じ誕生日）</a></li>
    </ul>
  </section>
${more.length ? `
  <section class="card prose" aria-labelledby="wd-more-title">
    <h2 id="wd-more-title">ほかの話題の人の運勢</h2>
    <ul class="wd-list">
${more.map((o) => `      <li><a href="../${slug(o)}/">${esc(o.name)}の${YEAR}年の運勢</a></li>`).join("\n")}
    </ul>
  </section>
` : ""}
  <p class="wd-note">${esc(NOTE)}</p>
</main>

`;
  fs.mkdirSync(path.join(ROOT, rel), { recursive: true });
  fs.writeFileSync(path.join(ROOT, rel, "index.html"),
    head(rel, title, desc, `${p.name}の${YEAR}年の運勢｜えみり`, r.headline, 2) + body + foot(2));
  return r;
}

function indexPage(list) {
  const rel = "wadai/";
  const body = `<main id="main" class="wrap-narrow">
  <nav class="breadcrumb" aria-label="パンくずリスト">
    <ol>
      <li><a href="../">えみり</a></li>
      <li aria-current="page">話題の人の運勢</li>
    </ol>
  </nav>

  <section class="hero">
    <p class="eyebrow">${YEAR} FORTUNE</p>
    <h1>話題の人の${YEAR}年の運勢</h1>
    <p>いま話題の人の${YEAR}年の運勢を、生年月日から九星気学と数秘術で占います。新しい人を毎日追加しています。</p>
  </section>

  <section class="card prose">
    <ul class="wd-list">
${list.map((p) => { const r = readYear(p.birth, YEAR); return `      <li><a href="${slug(p)}/">${esc(p.name)}<small>${esc(r.headline)}</small></a></li>`; }).join("\n")}
    </ul>
  </section>

  <section class="card prose wd-cta">
    <h2>あなたの${YEAR}年の運勢は？</h2>
    <ul class="wd-links">
      <li><a class="btn" href="../kyusei/">九星気学で占う</a></li>
      <li><a class="btn" href="../suhijutsu/">数秘術で占う</a></li>
    </ul>
  </section>

  <p class="wd-note">${esc(NOTE)}</p>
</main>

`;
  fs.mkdirSync(path.join(ROOT, rel), { recursive: true });
  fs.writeFileSync(path.join(ROOT, rel, "index.html"),
    head(rel, `話題の人の${YEAR}年の運勢｜九星気学・数秘術で占う｜えみり`,
      `いま話題の人の${YEAR}年の運勢を、生年月日から九星気学と数秘術で占います。毎日更新。あなたの${YEAR}年の運勢も無料で占えます。`,
      `話題の人の${YEAR}年の運勢｜えみり`, `いま話題の人の${YEAR}年を、九星気学と数秘術で占います。`, 1) + body + foot(1));
}

// ---- 投稿文 ----
const tag = (s) => "#" + String(s).replace(/[\s・]/g, "");
export function posts(p, r) {
  const u = url(p);
  const b = r.birth;
  const x = [
    `【話題の人を占う🔮】`,
    `${p.name}さん（${b.year}年${b.month}月${b.day}日生まれ・${r.sign}）`,
    ``,
    `${YEAR}年は「${r.palaceTheme}」×「${r.personalYearTheme}」の年✨`,
    `${(r.palaceText.split("。").filter(Boolean)[1] || r.palaceText.split("。")[0])}。`,
    ``,
    `▶続きはこちら`,
    u,
    `${tag(p.name)} ${tag(YEAR + "年の運勢")} #占い`
  ].join("\n");
  const threads = [
    `いま話題の${p.name}さんの${YEAR}年を占いました🔮`,
    ``,
    `生年月日：${b.year}年${b.month}月${b.day}日（${r.sign}）`,
    `本命星：${r.honmei}／ライフパス：${r.lifePath}`,
    ``,
    `🌙九星気学：「${r.palaceTheme}」の年`,
    r.palaceText,
    ``,
    `🔢数秘術：パーソナルイヤー${r.personalYear}「${r.personalYearTheme}」`,
    r.personalYearText,
    ``,
    `あなたの${YEAR}年の運勢も、えみりで無料で占えます👇`,
    u,
    ``,
    `※占いは楽しみのひとつとしてどうぞ`
  ].join("\n");
  const insta = [
    `いま話題の${p.name}さんの${YEAR}年の運勢🔮`,
    ``,
    `${r.headline}✨`,
    ``,
    `🌙九星気学（本命星：${r.honmei}）`,
    r.palaceText,
    ``,
    `🔢数秘術（パーソナルイヤー${r.personalYear}）`,
    r.personalYearText,
    ``,
    `🎨ラッキーカラー：${r.luckyColor}`,
    ``,
    `あなたの${YEAR}年の運勢は、プロフィールのリンクから無料で占えます🌟`,
    `※占いは楽しみのひとつとしてどうぞ。ご本人・所属事務所とは関係ありません。`,
    ``,
    [tag(p.name), tag(YEAR + "年の運勢"), "#占い", "#九星気学", "#数秘術", tag(r.sign), "#運勢", "#無料占い"].join(" ")
  ].join("\n");
  const pinTitle = `${p.name}の${YEAR}年の運勢｜九星気学・数秘術`;
  const pinDesc = `${p.name}さん（${r.sign}・${r.honmei}）の${YEAR}年は「${r.palaceTheme}」×「${r.personalYearTheme}」の年。あなたの${YEAR}年の運勢も無料で占えます。`;
  return { x, threads, insta, pinTitle, pinDesc, url: u };
}

// ---- 実行 ----
const list = [...people].sort((a, b) => (b.addedAt || "").localeCompare(a.addedAt || ""));
fs.mkdirSync(path.join(DIR, "out"), { recursive: true });
for (const p of list) {
  const r = personPage(p, list);
  const ps = posts(p, r);
  fs.writeFileSync(path.join(DIR, "out", `posts-${slug(p)}.md`), [
    `# ${p.name}（${p.birth}）の投稿文`,
    `ページ：${ps.url}`,
    `画像：tools/wadai/out/cards/${slug(p)}-insta.png（Instagram 4:5）／${slug(p)}-pin.png（Pinterest 2:3）`,
    ``, `## X`, "```", ps.x, "```",
    ``, `## Threads`, "```", ps.threads, "```",
    ``, `## Instagram（画像＋キャプション）`, "```", ps.insta, "```",
    ``, `## Pinterest（ボード「${YEAR}年の運勢」）`, `タイトル：${ps.pinTitle}`, `説明：${ps.pinDesc}`, `リンク：${ps.url}`, ``
  ].join("\n"));
  fs.writeFileSync(path.join(DIR, "out", `card-${slug(p)}.json`), JSON.stringify({ name: p.name, year: YEAR, ...r }, null, 1));
}
indexPage(list);
console.log(`話題の人の運勢：${list.length}人のページと投稿文を作りました（${YEAR}年）`);
