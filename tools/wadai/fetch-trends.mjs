/*
 * 話題の人を探す：Googleトレンド（日本の急上昇ワード）→ Wikidata で人物と生年月日を調べる → 安全チェック
 *
 *   node tools/wadai/fetch-trends.mjs            候補を tools/wadai/candidates.json に書き出すだけ
 *   node tools/wadai/fetch-trends.mjs --pick 2   候補の上位2人を tools/wadai/people.json に追加する
 *
 * ネット接続が必要（trends.google.com と www.wikidata.org）。
 *
 * 対象外にする人（実在の人物を扱うための安全ルール。filter.mjs）
 *   - ニュースの見出しに、事件・訃報・病気・不祥事などの言葉がある（その話題で検索されている）
 *   - 18歳未満、亡くなっている、生年月日が日まで分からない
 *   - 政治家・皇族・王族・宗教指導者など（占いの対象にしない）
 *   - Wikidata で「人間」と確認できない、日本語版ウィキペディアの記事がない、名前が完全には一致しない
 *   - すでに people.json にいる
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { checkNews, checkPerson, normalizeName } from "./filter.mjs";

const DIR = path.dirname(fileURLToPath(import.meta.url));
const PEOPLE = path.join(DIR, "people.json");
const CANDIDATES = path.join(DIR, "candidates.json");
const UA = "emiri-uranai/1.0 (https://emiri-uranai.com; trend fortune)";

function todayJst() {
  const t = new Date(Date.now() + 9 * 3600e3);
  return { year: t.getUTCFullYear(), month: t.getUTCMonth() + 1, day: t.getUTCDate(), iso: t.toISOString().slice(0, 10) };
}

async function getText(url) {
  const r = await fetch(url, { headers: { "User-Agent": UA } });
  if (!r.ok) throw new Error(`${r.status} ${url}`);
  return r.text();
}
async function getJson(url) { return JSON.parse(await getText(url)); }

const unxml = (s) => s.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1").replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;/g, "'").trim();

export function parseTrends(xml) {
  const items = [];
  for (const m of xml.matchAll(/<item>([\s\S]*?)<\/item>/g)) {
    const body = m[1];
    const title = unxml((body.match(/<title>([\s\S]*?)<\/title>/) || [])[1] || "");
    const traffic = unxml((body.match(/<ht:approx_traffic>([\s\S]*?)<\/ht:approx_traffic>/) || [])[1] || "0");
    const news = [...body.matchAll(/<ht:news_item_title>([\s\S]*?)<\/ht:news_item_title>/g)].map((x) => unxml(x[1]));
    const urls = [...body.matchAll(/<ht:news_item_url>([\s\S]*?)<\/ht:news_item_url>/g)].map((x) => unxml(x[1]));
    if (title) items.push({ term: title, traffic: Number(traffic.replace(/[^0-9]/g, "")) || 0, news, newsUrls: urls });
  }
  return items;
}

const claimVal = (e, p) => (e.claims[p] || []).map((c) => c.mainsnak && c.mainsnak.datavalue && c.mainsnak.datavalue.value).filter(Boolean);

async function lookupPerson(term) {
  const s = await getJson(`https://www.wikidata.org/w/api.php?action=wbsearchentities&format=json&language=ja&uselang=ja&type=item&limit=5&origin=*&search=${encodeURIComponent(term)}`);
  const ids = (s.search || []).map((x) => x.id);
  if (!ids.length) return null;
  const g = await getJson(`https://www.wikidata.org/w/api.php?action=wbgetentities&format=json&props=labels|descriptions|claims|sitelinks&languages=ja&origin=*&ids=${ids.join("|")}`);
  for (const id of ids) {
    const e = g.entities[id];
    if (!e) continue;
    const label = (e.labels.ja || {}).value || "";
    if (normalizeName(label) !== normalizeName(term)) continue;
    const birthRaw = claimVal(e, "P569")[0];
    return {
      id, name: label,
      description: (e.descriptions.ja || {}).value || "",
      isHuman: claimVal(e, "P31").some((v) => v.id === "Q5"),
      occupations: claimVal(e, "P106").map((v) => v.id),
      positions: claimVal(e, "P39").map((v) => v.id),
      noble: claimVal(e, "P97").length > 0 || claimVal(e, "P53").length > 0, // 爵位・家（王族・皇族など）
      dead: claimVal(e, "P570").length > 0,
      birth: birthRaw && birthRaw.precision >= 11 ? birthRaw.time.slice(1, 11) : null, // 日まで分かるものだけ
      jawiki: e.sitelinks && e.sitelinks.jawiki ? e.sitelinks.jawiki.title : null
    };
  }
  return null;
}

async function main() {
  const args = process.argv.slice(2);
  const pickN = args.includes("--pick") ? Number(args[args.indexOf("--pick") + 1] || 1) : 0;
  const today = todayJst();
  const people = fs.existsSync(PEOPLE) ? JSON.parse(fs.readFileSync(PEOPLE, "utf8")) : [];
  const known = new Set(people.map((p) => p.id));

  const trends = parseTrends(await getText("https://trends.google.com/trending/rss?geo=JP"));
  const out = [];
  for (const t of trends) {
    const row = { term: t.term, traffic: t.traffic, news: t.news.slice(0, 3), newsUrls: t.newsUrls.slice(0, 3) };
    const newsNg = checkNews(t.news);
    if (newsNg) { out.push({ ...row, ok: false, reason: newsNg }); continue; }
    let p = null;
    try { p = await lookupPerson(t.term); } catch (e) { out.push({ ...row, ok: false, reason: "Wikidataの取得に失敗: " + e.message }); continue; }
    if (!p) { out.push({ ...row, ok: false, reason: "人物として見つからない" }); continue; }
    const ng = checkPerson(p, today) || (known.has(p.id) ? "すでに掲載済み" : null);
    out.push({ ...row, ok: !ng, reason: ng || "OK", person: p });
    await new Promise((r) => setTimeout(r, 300)); // Wikidataに負担をかけない
  }
  out.sort((a, b) => (b.ok - a.ok) || (b.traffic - a.traffic));
  fs.writeFileSync(CANDIDATES, JSON.stringify({ date: today.iso, candidates: out }, null, 1) + "\n");
  const ok = out.filter((c) => c.ok);
  console.log(`急上昇 ${trends.length}件 → 人物の候補 ${ok.length}人`);
  ok.slice(0, 10).forEach((c) => console.log(`  ○ ${c.person.name}（${c.person.birth}・${c.person.description}）検索${c.traffic}+ 話題：${c.news[0] || ""}`));

  if (pickN > 0) {
    const picked = ok.slice(0, pickN);
    for (const c of picked) {
      people.push({
        id: c.person.id, name: c.person.name, birth: c.person.birth, description: c.person.description,
        jawiki: c.person.jawiki, addedAt: today.iso, trend: { term: c.term, traffic: c.traffic, news: c.news[0] || "" }, status: "draft"
      });
    }
    fs.writeFileSync(PEOPLE, JSON.stringify(people, null, 1) + "\n");
    console.log(`people.json に ${picked.length}人を追加（status: draft。確認後に "published" にする）`);
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch((e) => { console.error(e); process.exit(1); });
}
