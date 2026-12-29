#!/usr/bin/env node
/*
 * 宇宙盤（算命学）：uchuban/index.html を作る
 *
 *   node tools/uchuban/generate.mjs
 *
 * 計算と文章の組み合わせは assets/js/content/uchuban.js（干支は四柱推命のエンジンで出す）。
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const TEMPLATE = fs.readFileSync(path.join(ROOT, "learn/suhijutsu/index.html"), "utf8");
const rel = "uchuban/";
const title = "宇宙盤の相性診断（算命学・無料）｜重なり・行動領域の見方｜えみり";
const desc = "生年月日から算命学の宇宙盤を無料で描きます。ふたりの行動領域（形）を重ね、共通の区分と重なりの割合の違い、線や点の場合、結果の見方を解説。";
const scripts = ["core/date.js", "core/dom.js", "core/profile.js", "core/birthdate-field.js", "core/astro.js", "content/kyusei-data.js", "engines/kyusei.js",
  "engines/shichusuimei.js", "content/uchuban.js", "pages/uchuban-page.js"]
  .map((s) => `<script defer src="../assets/js/${s}"></script>`).join("\n");
let head = TEMPLATE.slice(0, TEMPLATE.indexOf("<main"))
  .replace(/<title>.*?<\/title>/, `<title>${esc(title)}</title>`)
  .replace(/<meta name="description" content=".*?">/, `<meta name="description" content="${esc(desc)}">`)
  .replace(/https:\/\/emiri-uranai\.com\/learn\/suhijutsu\//g, `https://emiri-uranai.com/${rel}`)
  .replace(/<meta property="og:title" content=".*?">/, `<meta property="og:title" content="${esc(title)}">`)
  .replace(/<meta property="og:description" content=".*?">/, `<meta property="og:description" content="${esc(desc)}">`)
  .replace('<li><a href="../../learn/" aria-current="page">占いを知る</a></li>', '<li><a href="../../learn/">占いを知る</a></li>')
  .replace('<link rel="stylesheet" href="../../assets/css/common.css">', `<link rel="stylesheet" href="../../assets/css/common.css">\n<link rel="stylesheet" href="../../assets/css/uchuban.css">\n${scripts.replace(/\.\.\/assets/g, "../../assets")}`)
  .replace(/"\.\.\/\.\.\//g, '"../');
const foot = TEMPLATE.slice(TEMPLATE.indexOf("<footer")).replace(/"\.\.\/\.\.\//g, '"../');
const body = `<main id="main" class="wrap-narrow">
  <nav class="breadcrumb" aria-label="パンくずリスト">
    <ol>
      <li><a href="../">えみり</a></li>
      <li aria-current="page">宇宙盤（算命学）</li>
    </ol>
  </nav>

  <section class="hero">
    <p class="eyebrow">SANMEIGAKU</p>
    <h1>宇宙盤の相性診断（算命学・無料）</h1>
    <p>算命学の宇宙盤は、生まれた年・月・日の干支を60干支の円の上に置き、3つの点を結んだ形で「行動領域」を見る占いです。生年月日を入れると盤を描いて、あなたの行動範囲と得意な世界を読みます。お相手の生年月日も入れると、ふたりの形を重ねて比較できます。共通の区分と形の重なりは別の指標です。占いは娯楽・対話のきっかけとしてお楽しみください。</p>
    <ul class="badges" aria-label="特徴">
      <li class="badge">完全無料</li>
      <li class="badge">生年月日だけ</li>
      <li class="badge">相性もわかる</li>
    </ul>
  </section>

  <form id="uchuban-form" class="card" novalidate>
    <div data-birthdate="self"></div>
    <div data-birthdate="partner"></div>
    <p class="ub-form-note">相性を見るときは、お相手の生年月日も入れてください。空のままなら、あなたの宇宙盤だけを描きます。</p>
    <button type="submit" class="btn">宇宙盤を描く</button>
  </form>

  <div id="uchuban-result" class="ub-result" hidden></div>

  <section class="card prose" aria-labelledby="ub-how">
    <p class="eyebrow">HOW IT WORKS</p>
    <h2 id="ub-how">宇宙盤のしくみと見方</h2>
    <h3>宇宙盤の作り方</h3>
    <p>算命学では、生まれた年・月・日の干支（陰占）を使います。甲子から癸亥までの60の干支を円の上に順番に並べ、自分の3つの干支の位置を線で結ぶと、三角形ができます。この形を「行動領域」と呼び、ふだん動き回る範囲や、自然と足が向く世界を表すとされます。年と月は、立春や節入り（二十四節気）で区切って出しています。</p>
    <p>えみりの盤は、甲子を真上に置き、時計回りに並べています。盤の向きや4つの区分の呼び方は流派によってちがうため、ここではわかりやすい言葉で「守りと安定」「自由と自立」「挑戦と行動」「知性と戦略」の4つの世界に分けて読んでいます。</p>
    <h3>形の大きさで見る行動範囲</h3>
    <ul>
      <li><strong>広い三角形</strong>：いろいろな世界に顔を出す、行動範囲の広いタイプ。</li>
      <li><strong>小さい三角形</strong>：得意な世界をしぼって深く掘り下げる、専門家タイプ。</li>
      <li><strong>線や点</strong>：2つ以上の干支が同じ組み合わせ。こだわりと集中力がとても強いタイプ。</li>
    </ul>
    <h3>相性の見方：共通の世界と形の重なり</h3>
    <p>結果の金色があなた、紫がお相手です。まず、4つの区分のうち双方の形が通る「共通の世界」の数を見ます。次に二つの三角形が交差する面積を、小さいほうの三角形の面積で割った割合を見ます。えみりでは細かい格子を用いた概算なので、端のごく小さな重なりは丸められる場合があります。100%でも完全一致とは限らず、小さい形が大きな形に含まれる場合もあります。</p>
    <ul>
      <li><strong>共通の区分があるが、形がほとんど重ならない</strong>：同じ世界にいても活動する場所が違う、という読み方です。共通の趣味でも参加する場や過ごし方が違う例を考えてみましょう。</li>
      <li><strong>形が大きく重なる</strong>：共通の活動を楽しみつつ、それぞれの時間も確保できているか振り返る題材に。</li>
      <li><strong>重なりがゼロ・小さい</strong>：関係が悪いという意味ではありません。気軽に共有できる時間や、お互いが大切にしたいことを話すきっかけに。</li>
      <li><strong>線や点の形</strong>：年・月・日の干支が重複して面積のある三角形にならない場合。重なりの割合は表示せず、共通の世界を参考にします。0%とは異なります。</li>
    </ul>
    <p>重なりの割合は盤の図形の比較であり、相性の点数ではありません。関係の良し悪しや結婚・別れを判断する根拠ではなく、会話や自己理解の参考として使ってください。</p>
    <p><a href="#uchuban-form">生年月日を入力して、ふたりの宇宙盤を比較する</a></p>
    <p>同じ干支を使う占いには<a href="../shichusuimei/">四柱推命</a>があり、命式の星や天中殺もくわしく見られます。ほかの相性占いは<a href="../aisho/">相性占いの一覧</a>からどうぞ。</p>
  </section>
</main>

`;
fs.mkdirSync(path.join(ROOT, rel), { recursive: true });
fs.writeFileSync(path.join(ROOT, rel, "index.html"), head + body + foot);
console.log("uchuban/ を作成");
