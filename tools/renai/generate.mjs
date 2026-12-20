#!/usr/bin/env node
/*
 * 復縁占い（fukuen/）・片思い占い（kataomoi/）を作る
 *
 *   node tools/renai/generate.mjs
 *
 * 計算と文章は assets/js/content/renai.js（相性は content/sougou-aisho.js の8つの占術）。
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const TEMPLATE = fs.readFileSync(path.join(ROOT, "learn/suhijutsu/index.html"), "utf8");
const SCRIPTS = ["core/date.js", "core/dom.js", "core/profile.js", "core/birthdate-field.js", "core/astro.js", "core/kyureki.js", "vendor/astronomy-engine-2.1.19.min.js",
  "content/kyusei-data.js", "engines/kyusei.js", "engines/shichusuimei.js", "engines/numerology.js", "engines/horoscope.js", "engines/jyotish.js", "engines/maya.js", "engines/shukuyo.js",
  "content/uchuban.js", "content/sougou-aisho.js", "content/renai.js", "pages/renai-page.js"];

const radios = (name, legend, items) => `    <fieldset class="sg-relation rn-q">
      <legend>${legend}</legend>
${items.map(([v, t], i) => `      <label><input type="radio" name="${name}" value="${v}"${i === 0 ? " checked" : ""}> ${t}</label>`).join("\n")}
    </fieldset>`;

const PAGES = {
  fukuen: {
    title: "復縁占い（無料）｜生年月日で見る復縁の可能性と、動きやすい時期｜えみり",
    desc: "生年月日だけでわかる無料の復縁占い。8つの占術で見るふたりの縁と、これからの6か月で歩み寄りやすい月、別れてからの期間や連絡の状況に合わせたアドバイスを占います。登録なし。",
    ogTitle: "復縁占い｜ふたりの縁と、動きやすい時期｜えみり",
    eyebrow: "REUNION", h1: "復縁占い｜ふたりの縁と、歩み寄りやすい時期",
    lead: "あなたの生年月日と、わかればお相手の生年月日、今の状況を選んでください。8つの占術で見るふたりの縁と、これからの6か月で歩み寄りやすい月、今の状況に合わせたアドバイスを占います。",
    qs: [
      radios("period", "別れてからの期間", [["m1", "1か月以内"], ["m6", "半年以内"], ["y1", "1年以内"], ["over", "1年以上"]]),
      radios("contact", "今の連絡の状況", [["now", "今も連絡を取っている"], ["some", "ときどき連絡がある"], ["none", "連絡していない"], ["blocked", "ブロック・連絡を断られている"]]),
      radios("reason", "別れたきっかけ", [["natural", "自然消滅"], ["fight", "けんか・すれ違い"], ["them", "相手から"], ["me", "自分から"], ["distance", "距離・環境"]])
    ],
    button: "復縁を占う",
    how: `<p>ふたりの縁は、数秘術・九星気学・四柱推命・星座・宿曜・マヤ暦・インド占星術・宇宙盤の8つの占術の相性をまとめた総合点で見ています（お相手の生年月日を入れたときだけ）。動きやすい月は、あなたの数秘術のパーソナルマンス（月ごとのテーマ）から、「仲直り・歩み寄り」「再会のきっかけ」「気持ちを伝え直す」に向く月を選んでいます。</p>
    <p>アドバイスは、選んでいただいた今の状況に合わせた文章です。復縁は、ふたりの気持ちがそろってはじめて叶うもの。相手が距離を置きたいと伝えているときは、連絡を控えることをおすすめしています。</p>`,
    read: `<h3>結果の読み方（架空の例）</h3>
    <p>たとえば「総合点78点、いちばん響き合うのは宿曜占星術、動きやすい月は3か月後」と出たら、ふたりの縁そのものは決して弱くなく、連絡を再開するなら焦らず、自分の生活を整えたうえで、動きやすい月に軽い近況報告から始めるのが向いている、という読み方をします。点数だけで「復縁できる・できない」を決める占いではありません。</p>
    <h3>よくある質問</h3>
    <p><strong>相手の生年月日がわかりません。</strong>空けたままで占えます。その場合はふたりの縁の総合点は出ず、あなたの動きやすい月と、今の状況に合わせたアドバイスを表示します。</p>
    <p><strong>総合点が低く出ました。あきらめるべきですか？</strong>点は8つの占術の平均を置きかえた目安で、関係の結末を決めるものではありません。低く出た占術は「すれ違いやすい部分」の手がかりとして読み、連絡の頻度や伝え方を調整する材料にしてください。</p>
    <p><strong>何度も占い直すと結果は変わりますか？</strong>同じ生年月日・同じ状況なら、縁の総合点は同じ結果になります。動きやすい月は今月から6か月分を見るため、月が替わると表示される月も移っていきます。</p>`,
    more: `<p>片思いの相手との今後は<a href="../kataomoi/">片思い占い</a>で、ふたりの相性をくわしく見るなら<a href="../aisho/">相性占い（8つの占術の総合診断）</a>で占えます。元恋人の夢を見たときは<a href="../yume/motokare/">元彼・元カノの夢の意味</a>もどうぞ。</p>`
  },
  kataomoi: {
    title: "片思い占い（無料）｜生年月日で見る相手との縁と、気持ちを伝える時期｜えみり",
    desc: "生年月日だけでわかる無料の片思い占い。8つの占術で見る相手との縁と、これからの6か月で気持ちを伝えやすい月、ふたりの関係や連絡の状況に合わせたアドバイスを占います。登録なし。",
    ogTitle: "片思い占い｜相手との縁と、気持ちを伝える時期｜えみり",
    eyebrow: "CRUSH", h1: "片思い占い｜相手との縁と、気持ちを伝える時期",
    lead: "あなたの生年月日と、わかれば相手の生年月日、今の関係を選んでください。8つの占術で見る相手との縁と、これからの6か月で気持ちを伝えやすい月、今の状況に合わせたアドバイスを占います。",
    qs: [
      radios("relation", "相手との関係", [["new", "知り合ったばかり"], ["friend", "友達"], ["work", "職場・学校"], ["online", "SNS・アプリ"]]),
      radios("contact", "話す・連絡する頻度", [["often", "よく話す"], ["some", "ときどき"], ["rare", "ほとんどない"]]),
      radios("feeling", "相手の反応の手応え", [["good", "手応えあり"], ["unsure", "よくわからない"], ["low", "脈なしかも"]])
    ],
    button: "片思いを占う",
    how: `<p>相手との縁は、数秘術・九星気学・四柱推命・星座・宿曜・マヤ暦・インド占星術・宇宙盤の8つの占術の相性をまとめた総合点で見ています（相手の生年月日を入れたときだけ）。気持ちを伝えやすい月は、あなたの数秘術のパーソナルマンス（月ごとのテーマ）から、「新しい一歩」「距離が縮まる」「愛情が深まる」に向く月を選んでいます。</p>
    <p>アドバイスは、選んでいただいた今の関係に合わせた文章です。恋は相手のペースも大切。占いは、あなたが一歩を踏み出すための目安として使ってください。</p>`,
    read: `<h3>結果の読み方（架空の例）</h3>
    <p>たとえば「総合点82点、いちばん響き合うのは数秘術、気持ちを伝えやすい月は来月」と出たら、価値観の土台が合いやすい相手なので、来月に向けて会話の機会を少し増やし、相手の反応を見ながら気持ちを伝える準備をする、という読み方をします。点数だけで「両思いになる・ならない」を決める占いではありません。</p>
    <h3>よくある質問</h3>
    <p><strong>相手の生年月日がわかりません。</strong>空けたままで占えます。その場合はふたりの縁の総合点は出ず、あなたの気持ちを伝えやすい月と、今の関係に合わせたアドバイスを表示します。</p>
    <p><strong>総合点が低く出ました。脈なしですか？</strong>点は8つの占術の平均を置きかえた目安で、相手の気持ちそのものを表すものではありません。低く出た占術は「ちがいが出やすい部分」の手がかりとして読み、相手のペースや価値観を知る材料にしてください。</p>
    <p><strong>何度も占い直すと結果は変わりますか？</strong>同じ生年月日・同じ状況なら、縁の総合点は同じ結果になります。伝えやすい月は今月から6か月分を見るため、月が替わると表示される月も移っていきます。</p>`,
    more: `<p>別れた相手とのことは<a href="../fukuen/">復縁占い</a>で、ふたりの相性をくわしく見るなら<a href="../aisho/">相性占い（8つの占術の総合診断）</a>で、名前だけで見るなら<a href="../suhijutsu/namae/">名前の相性</a>で占えます。好きな人の夢を見たときは<a href="../yume/sukinahito/">好きな人の夢の意味</a>もどうぞ。</p>`
  }
};

for (const [slug, p] of Object.entries(PAGES)) {
  const rel = `${slug}/`;
  const head = TEMPLATE.slice(0, TEMPLATE.indexOf("<main"))
    .replace(/<title>.*?<\/title>/, `<title>${esc(p.title)}</title>`)
    .replace(/<meta name="description" content=".*?">/, `<meta name="description" content="${esc(p.desc)}">`)
    .replace(/https:\/\/emiri-uranai\.com\/learn\/suhijutsu\//g, `https://emiri-uranai.com/${rel}`)
    .replace(/<meta property="og:title" content=".*?">/, `<meta property="og:title" content="${esc(p.ogTitle)}">`)
    .replace(/<meta property="og:description" content=".*?">/, `<meta property="og:description" content="${esc(p.lead.slice(0, 60))}">`)
    .replace('<li><a href="../../learn/" aria-current="page">占いを知る</a></li>', '<li><a href="../../learn/">占いを知る</a></li>')
    .replace('<link rel="stylesheet" href="../../assets/css/common.css">', `<link rel="stylesheet" href="../../assets/css/common.css">\n<link rel="stylesheet" href="../../assets/css/tekishoku.css">\n<link rel="stylesheet" href="../../assets/css/sougou-aisho.css">\n${SCRIPTS.map((s) => `<script defer src="../../assets/js/${s}"></script>`).join("\n")}`)
    .replace(/"\.\.\/\.\.\//g, '"../');
  const foot = TEMPLATE.slice(TEMPLATE.indexOf("<footer")).replace(/"\.\.\/\.\.\//g, '"../');
  const body = `<main id="main" class="wrap-narrow">
  <nav class="breadcrumb" aria-label="パンくずリスト">
    <ol>
      <li><a href="../">えみり</a></li>
      <li aria-current="page">${slug === "fukuen" ? "復縁占い" : "片思い占い"}</li>
    </ol>
  </nav>

  <section class="hero">
    <p class="eyebrow">${p.eyebrow}</p>
    <h1>${esc(p.h1)}</h1>
    <p>${esc(p.lead)}</p>
    <ul class="badges" aria-label="特徴">
      <li class="badge">完全無料</li>
      <li class="badge">登録なし</li>
      <li class="badge">8つの占術</li>
    </ul>
  </section>

  <form id="renai-form" class="card" novalidate data-kind="${slug}">
    <div data-birthdate="self"></div>
    <div data-birthdate="partner"></div>
    <p class="ub-form-note">お相手の生年月日がわからなければ、空けたままで大丈夫です（ふたりの縁の点数だけ出ません）。</p>
${p.qs.join("\n")}
    <button type="submit" class="btn">${p.button}</button>
  </form>

  <div id="renai-result" class="sg-result" hidden></div>

  <section class="card prose" aria-labelledby="rn-how">
    <h2 id="rn-how">${slug === "fukuen" ? "復縁占い" : "片思い占い"}のしくみ</h2>
    ${p.how}
    <h3>8つの占術は、それぞれ何を見ているか</h3>
    <p>ひとつの占術だけで決めつけないよう、えみりでは成り立ちのちがう8つの占術を組み合わせています。各占術の判定を0〜100点の目安に置きかえ、その平均から総合点を出します。結果では、どの占術でいちばん響き合っているかもあわせて表示します。</p>
    <ul>
      <li><strong>数秘術</strong>：生年月日から出すライフパスの組み合わせ。価値観の土台の合いやすさを見ます。</li>
      <li><strong>九星気学</strong>：本命星と月命星の五行の関係。支え合うか、刺激し合うかを見ます。年の区切りは立春の時刻で判定します。</li>
      <li><strong>四柱推命</strong>：日干の五行と日支の関係。引き合う力と、暮らしのリズムの合いやすさを見ます。</li>
      <li><strong>星座（ホロスコープ）</strong>：太陽と月の星座のエレメント。表の顔と、心の動き方の合いやすさを見ます。</li>
      <li><strong>宿曜占星術</strong>：本命宿どうしの「三九の秘法」の関係。縁の種類を見ます。</li>
      <li><strong>マヤ暦</strong>：KINどうしの特別な組み合わせ（神秘KIN・類似KINなど）の有無を見ます。</li>
      <li><strong>インド占星術</strong>：アシュタクータ（36点満点）の伝統的な相性判定を見ます。</li>
      <li><strong>宇宙盤（算命学）</strong>：ふたりの持つ世界の重なり。共通する世界が多いほど、通じ合いやすいと読みます。</li>
    </ul>
    <p>占術ごとに見る角度がちがうため、点がそろうふたりもいれば、ある占術では高く、別の占術では低く出るふたりもいます。えみりでは、そのばらつき自体を「惹かれる部分と、すれ違う部分」として読むことをおすすめしています。</p>
    ${p.read}
    ${p.more}
  </section>
</main>

`;
  fs.mkdirSync(path.join(ROOT, rel), { recursive: true });
  fs.writeFileSync(path.join(ROOT, rel, "index.html"), head + body + foot);
}
console.log("fukuen/・kataomoi/ を作成");
