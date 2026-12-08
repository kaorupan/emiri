/*
 * SNSの投稿文を作る（今日の運勢 ＋ えみりの宣伝）
 *
 *   node tools/sns/generate.mjs [--date 2026-12-07]
 *
 * 出力（サイトには公開されない）：
 *   tools/sns/out/<日付>.md          X・Threads・Instagram・Pinterest の投稿文
 *   tools/sns/out/<日付>.json        画像用のデータ（python3 tools/sns/card.py が読む）
 *
 * 今日の運勢：unsei/<日付>/ のページ（毎日0:05に自動で作られる）へのリンク。計算は今日の運勢と同じ（engines/daily.js）。
 * 宣伝：tools/sns/promo.json を日付ごとに順番に1つ使う。
 */
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
const require = createRequire(import.meta.url);
const daily = require(path.join(ROOT, "assets/js/engines/daily.js"));
const text = require(path.join(ROOT, "assets/js/content/daily-text.js"));
const KD = require(path.join(ROOT, "assets/js/content/kyusei-data.js"));
const BASE = JSON.parse(fs.readFileSync(path.join(ROOT, "site.config.json"), "utf8")).baseUrl.replace(/\/+$/, "");
const promo = JSON.parse(fs.readFileSync(path.join(ROOT, "tools/sns/promo.json"), "utf8")).items;

const arg = (n) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : null; };
const jst = new Date(Date.now() + 9 * 3600e3);
const iso = arg("--date") || jst.toISOString().slice(0, 10);
const [Y, M, D] = iso.split("-").map(Number);
const WD = "日月火水木金土"[new Date(Date.UTC(Y, M - 1, D)).getUTCDay()];
const MEDAL = ["🥇", "🥈", "🥉"];
const tag = (s) => "#" + String(s).replace(/[\s・（）()]/g, "");

const r = daily.calculateDaily({ year: Y, month: M, day: D });
const v = text.buildDaily(r);
const zod = v.zodiac;
const stars = r.kyusei.map((k) => ({ rank: k.rank, name: KD.STARS[k.star].name }));
const zodTag = tag(zod[0].name), starTag = tag(stars[0].name);
const dayUrl = `${BASE}/unsei/${iso}/`;
const dateLabel = `${M}月${D}日（${WD}）`;
const dayNo = Math.floor(Date.UTC(Y, M - 1, D) / 86400000);

// ---- ハッシュタグ（毎日入れ替える） ----
// 日付から決まる順番でシャッフルするので、同じ日なら何度作っても同じ、日が変われば変わる。
const POOL = JSON.parse(fs.readFileSync(path.join(ROOT, "tools/sns/hashtags.json"), "utf8")).pool;
function rng(seed) { return () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const shuffled = (() => { const a = POOL.slice(), r = rng(dayNo); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; })();
const used = new Set();
function pickTags(n, exclude = []) {
  const ex = new Set(exclude.map((t) => t.replace(/^#/, "")));
  const out = [];
  for (const t of shuffled) { if (out.length >= n) break; if (ex.has(t) || used.has(t)) continue; out.push(t); used.add(t); }
  return out.map(tag);
}

// ---- 今日の運勢 ----
const x = [
  `【${dateLabel}の運勢🌙】`,
  `12星座ランキング`,
  ...zod.slice(0, 3).map((z, i) => `${MEDAL[i]}${z.name}：${z.keyword}`),
  ``,
  `あなたの星座は何位？`,
  `▶全順位とアドバイス`,
  dayUrl,
  ["#今日の運勢", zodTag, ...pickTags(2, ["今日の運勢", zod[0].name])].join(" ")
].join("\n");

const threads = [
  `${dateLabel}の運勢🌙 12星座ランキング`,
  ``,
  ...zod.map((z) => `${z.rank <= 3 ? MEDAL[z.rank - 1] : z.rank + "位"} ${z.name}：${z.keyword}`),
  ``,
  `👑1位の${zod[0].name}：${zod[0].text}`,
  ``,
  `九星気学の1位は${stars[0].name}✨`,
  `アドバイスと九星の全順位はこちら👇`,
  dayUrl,
  ``,
  pickTags(1)[0]
].join("\n");

const insta = [
  `${dateLabel}の運勢🌙`,
  `12星座ランキング`,
  ``,
  ...zod.map((z) => `${z.rank <= 3 ? MEDAL[z.rank - 1] : z.rank + "位"} ${z.name}：${z.keyword}`),
  ``,
  `👑1位 ${zod[0].name}`,
  zod[0].text,
  `💡${zod[0].advice}`,
  ``,
  `全星座のアドバイスは、プロフィールのリンク「えみり」から🔮`,
  `※占いは楽しみのひとつとしてどうぞ`,
  ``,
  ["#今日の運勢", "#星座占い", "#占い", `#${M}月${D}日の運勢`, zodTag, starTag, ...pickTags(6, ["今日の運勢", "星座占い", "占い"])].join(" ")
].join("\n");

const pin = {
  title: `${M}月${D}日の運勢｜12星座ランキング`,
  desc: `${dateLabel}の12星座ランキング。1位は${zod[0].name}（${zod[0].keyword}）。全星座のアドバイスと九星気学の順位は、無料占いサイト「えみり」で。`,
  url: dayUrl
};

// ---- 宣伝（日付で順番に） ----
const p = promo[dayNo % promo.length];
const pUrl = `${BASE}/${p.path}`;
const promoX = [p.hook, ``, p.body, `無料・登録なしで占えます🌙`, ``, pUrl, [...p.tags.map(tag), ...pickTags(1, p.tags)].join(" ")].join("\n");
const promoThreads = [p.hook, ``, p.body, ``, `えみりなら、無料・登録なしで占えます🌙`, pUrl].join("\n");

// X は全角を2文字として280まで（URLは23文字）
export function xWeight(s) {
  let w = 0;
  for (const ch of s.replace(/https?:\/\/\S+/g, "U".repeat(23))) w += /[\u0000-ჿ -‍‐-‟′-‷]/.test(ch) ? 1 : 2;
  return w;
}
for (const [name, t] of [["今日の運勢X", x], ["宣伝X", promoX]]) {
  if (xWeight(t) > 280) throw new Error(`${name}が長すぎます（${xWeight(t)}/280）`);
}

const OUT = path.join(ROOT, "tools/sns/out");
fs.mkdirSync(OUT, { recursive: true });
const md = [
  `# ${dateLabel}の投稿`,
  ``,
  `## ① 今日の運勢`,
  `リンク先：${dayUrl}（公開されているか先に確認する）`,
  `画像：tools/sns/out/cards/${iso}-insta.png（Instagram）／${iso}-pin.png（Pinterest）`,
  ``, `### X`, "```", x, "```",
  ``, `### Threads`, "```", threads, "```",
  ``, `### Instagram（画像＋キャプション）`, "```", insta, "```",
  ``, `### Pinterest（ボード「今日の運勢」）`, `タイトル：${pin.title}`, `説明：${pin.desc}`, `リンク：${pin.url}`,
  ``,
  `## ② えみりの宣伝（${p.path}）`,
  ``, `### X`, "```", promoX, "```",
  ``, `### Threads`, "```", promoThreads, "```",
  ``
].join("\n");
fs.writeFileSync(path.join(OUT, `${iso}.md`), md);
fs.writeFileSync(path.join(OUT, `${iso}.json`), JSON.stringify({ iso, dateLabel, zodiac: zod.map((z) => ({ rank: z.rank, name: z.name, keyword: z.keyword })), top: { name: zod[0].name, text: zod[0].text, advice: zod[0].advice }, star1: stars[0].name }, null, 1));
console.log(`投稿文を作りました：tools/sns/out/${iso}.md（X ${xWeight(x)}/280・宣伝X ${xWeight(promoX)}/280）`);
