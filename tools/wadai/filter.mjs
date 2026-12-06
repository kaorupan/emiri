/*
 * 話題の人を占うときの安全チェック（実在の人物を扱うためのルール）
 * どれかに当てはまったら、その理由（文字列）を返す。問題がなければ null。
 */
import { ageOn } from "./fortune.mjs";

// ニュースの見出しにこれがあれば、その人は占わない（事件・訃報・病気・不祥事・私生活のトラブルなど）
export const NG_NEWS = [
  "逮捕", "容疑", "送検", "起訴", "判決", "裁判", "訴訟", "告訴", "被害", "加害", "事件", "事故", "死去", "死亡", "亡くな", "訃報",
  "急逝", "他界", "自殺", "病気", "闘病", "入院", "手術", "がん", "療養", "休養", "活動休止", "不倫", "離婚", "破局", "別居",
  "熱愛", "交際", "妊娠", "不祥事", "謝罪", "炎上", "騒動", "疑惑", "告発", "暴行", "ハラスメント", "セクハラ", "パワハラ",
  "薬物", "脱税", "詐欺", "解雇", "契約解除", "降板", "引退", "失踪", "行方不明", "虐待", "いじめ", "盗撮", "飲酒運転", "賭博"
];

// 職業・役職（Wikidata）：政治家・君主・外交官・裁判官・宗教者など
export const NG_OCCUPATIONS = new Set([
  "Q82955", // 政治家
  "Q116", // 君主
  "Q193391", // 外交官
  "Q16533", // 裁判官
  "Q15995642", // 宗教指導者
  "Q250867", // 聖職者
  "Q42603", // 司祭
  "Q1423891" // 宗教家
]);

// 説明文にこれがあれば対象外
export const NG_DESCRIPTION = ["政治家", "議員", "首相", "総理", "大臣", "知事", "市長", "町長", "村長", "大統領", "皇族", "王族", "天皇",
  "皇后", "親王", "王子", "王女", "宗教", "教祖", "容疑者", "死刑", "受刑者", "犯罪"];

export function normalizeName(s) {
  return String(s || "").normalize("NFKC").replace(/[\s・＝=]/g, "").toLowerCase();
}

export function checkNews(titles) {
  for (const t of titles || []) {
    const hit = NG_NEWS.find((w) => t.includes(w));
    if (hit) return `ニュースに「${hit}」（${t.slice(0, 40)}）`;
  }
  return null;
}

/*
 * p: { isHuman, birth: "YYYY-MM-DD"|null, dead, occupations: [Qid], positions: [Qid], noble, description, jawiki }
 * today: { year, month, day }
 */
export function checkPerson(p, today) {
  if (!p.isHuman) return "人物ではない";
  if (!p.jawiki) return "日本語版ウィキペディアの記事がない";
  if (!p.birth) return "生年月日が日まで分からない";
  if (p.dead) return "亡くなっている";
  if (ageOn(p.birth, today) < 18) return "18歳未満";
  if ((p.occupations || []).some((q) => NG_OCCUPATIONS.has(q))) return "政治家・宗教者などの職業";
  if ((p.positions || []).length) return "公職・役職についている（政治家など）";
  if (p.noble) return "皇族・王族など";
  const d = NG_DESCRIPTION.find((w) => (p.description || "").includes(w));
  if (d) return `説明文に「${d}」`;
  return null;
}
