/*
 * 話題の人の「年の運勢」を計算する（DOM・ネット接続なし。同じ入力からはいつも同じ結果）
 *
 *   九星気学：本命星と、その年の年盤で本命星が入る宮（気学の年は立春から）
 *   数秘術　：ライフパスナンバーと、その年のパーソナルイヤー
 *   西洋占星術：太陽星座
 *
 * 実在の人物を扱うので、文章は前向きなものだけにする。
 * 病気・別れ・事故・事件など、悪い出来事を予言するような言葉は使わない（tests/wadai.test.js で確認）。
 */
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
const require = createRequire(import.meta.url);
const R = (p) => require(path.join(ROOT, p));
const K = R("assets/js/engines/kyusei.js");
const N = R("assets/js/engines/numerology.js");
const D = R("assets/js/engines/daily.js");
const KD = R("assets/js/content/kyusei-data.js");
const NT = R("assets/js/content/numerology-text.js");
const HT = R("assets/js/content/horoscope-text.js");

export const SIGN_NAMES = ["牡羊座", "牡牛座", "双子座", "蟹座", "獅子座", "乙女座", "天秤座", "蠍座", "射手座", "山羊座", "水瓶座", "魚座"];

// 年盤で本命星が入る宮の、1年のテーマ（話題の人ページ用。前向きな言い方だけにしたもの）
export const PALACE = {
  son: { name: "巽宮", theme: "信頼が実る", text: "これまで積み重ねてきたことが信頼として実り、良いご縁や大きな話がまとまりやすい年。" },
  ken: { name: "乾宮", theme: "大舞台で活躍", text: "力が満ちて、大きな役割や舞台に恵まれやすい年。実力がまっすぐ評価されそうです。" },
  shin: { name: "震宮", theme: "新しいスタート", text: "新しい挑戦が動き出しやすい年。発表や新しい企画など、スタートのニュースがよく似合います。" },
  da: { name: "兌宮", theme: "喜びと実り", text: "楽しいことや実りに恵まれる年。人との交流がにぎやかになり、笑顔の場面が増えそうです。" },
  ri: { name: "離宮", theme: "注目が集まる", text: "ひときわ注目を集め、才能が光る年。ひらめきや美的センスが冴えわたりそうです。" },
  kon: { name: "坤宮", theme: "力をたくわえる", text: "じっくり力をたくわえる年。地道に積み上げたことが、次の大きな飛躍の土台になります。" },
  gon: { name: "艮宮", theme: "新しいステージへ", text: "新しいステージへ切り替わる年。これまでとは違う一面を見せてくれるかもしれません。" },
  kan: { name: "坎宮", theme: "充電と学び", text: "内側にエネルギーをためる年。学びや準備に向いていて、次の9年に向けた力を育てます。" },
  center: { name: "中宮", theme: "9年に一度の節目", text: "9年に一度めぐってくる節目の年。これからの方向をじっくり定める、大切な転機になりそうです。" }
};

// 数秘術のパーソナルイヤー（話題の人ページ用のひとこと）
export const YEAR_NUMBER = {
  1: "新しいサイクルが始まる年。自分から動くほど流れが生まれます。",
  2: "人とのつながりを丁寧に育てる年。協力から大きな成果が生まれます。",
  3: "発信や表現が輝く年。人前に出るほどチャンスが増えていきます。",
  4: "土台を固める年。コツコツ続けたことが確かな形になります。",
  5: "変化と自由の年。新しい出会いや環境が、可能性を広げてくれます。",
  6: "愛と思いやりの年。身近な人との絆がいっそう深まりそうです。",
  7: "自分を深める年。学びや研究から、新しい答えが見つかります。",
  8: "成果をつかむ年。積み上げてきた努力が、目に見える結果につながります。",
  9: "ひとつの区切りを迎える年。次の9年に向けて、心も環境も整っていきます。"
};

// 九星の伝統的な色（開運のヒント）。kantei-text.js の STAR_LUCKY と同じ
export const LUCKY = { 1: "白・水色", 2: "黄・茶", 3: "青・緑", 4: "緑・青", 5: "黄・茶", 6: "白・金", 7: "金・白", 8: "白・黄", 9: "紫・赤" };

function core(n) { return n === 11 ? 2 : n === 22 ? 4 : n === 33 ? 6 : n; }

/*
 * birth: "YYYY-MM-DD"、year: 占う年（例 2027）
 */
export function readYear(birth, year) {
  const [y, m, d] = birth.split("-").map(Number);
  if (!y || !m || !d) throw new Error("生年月日の形が正しくありません: " + birth);
  const ky = K.calculateKyusei({ year: y, month: m, day: d });
  const honmei = ky.honmei;
  const yearStar = K.yearStar(year);
  const palaceKey = D.palaceOf(honmei, yearStar);
  const palace = PALACE[palaceKey];
  const lifePath = N.lifePath(y, m, d);
  const py = core(N.personalYear(m, d, year));
  const signIdx = D.calculateDaily({ year: 2024, month: m, day: d }).birthday.signs[0].sign;
  const sign = SIGN_NAMES[signIdx];
  const star = KD.STARS[honmei];
  return {
    birth: { year: y, month: m, day: d },
    year,
    sign, signKeyword: HT.SUN[sign].keyword,
    honmei: star.name, honmeiShort: star.short, luckyColor: LUCKY[honmei],
    palaceKey, palaceName: palace.name, palaceTheme: palace.theme, palaceText: palace.text,
    lifePath, lifePathTheme: (NT.TRAITS[core(lifePath)] || {}).key || "",
    personalYear: py, personalYearTheme: NT.PERSONAL_YEAR[py].theme, personalYearText: YEAR_NUMBER[py],
    // 九星気学の年は立春で切り替わる（例：2027年2月4日〜2028年2月3日）
    headline: `${year}年は「${palace.theme}」×「${NT.PERSONAL_YEAR[py].theme}」の年`
  };
}

export function ageOn(birth, today) {
  const [y, m, d] = birth.split("-").map(Number);
  let age = today.year - y;
  if (today.month < m || (today.month === m && today.day < d)) age--;
  return age;
}
