// 話題の人の運勢（tools/wadai）：安全チェックと、文章に悪い予言が入らないこと
const test = require("node:test");
const assert = require("node:assert");

test("話題の人：安全チェックと文章", async () => {
  const F = await import("../tools/wadai/filter.mjs");
  const W = await import("../tools/wadai/fortune.mjs");
  const today = { year: 2026, month: 12, day: 7 };
  const ok = { isHuman: true, jawiki: "x", birth: "1990-05-01", dead: false, occupations: ["Q33999"], positions: [], noble: false, description: "日本の俳優" };

  assert.equal(F.checkPerson(ok, today), null);
  assert.ok(F.checkPerson({ ...ok, birth: "2010-01-01" }, today), "18歳未満は対象外");
  assert.ok(F.checkPerson({ ...ok, dead: true }, today), "亡くなった人は対象外");
  assert.ok(F.checkPerson({ ...ok, occupations: ["Q82955"] }, today), "政治家は対象外");
  assert.ok(F.checkPerson({ ...ok, positions: ["Q123"] }, today), "公職は対象外");
  assert.ok(F.checkPerson({ ...ok, description: "日本の皇族" }, today), "皇族は対象外");
  assert.ok(F.checkPerson({ ...ok, birth: null }, today), "生年月日が不明なら対象外");
  assert.ok(F.checkPerson({ ...ok, jawiki: null }, today));
  assert.ok(F.checkNews(["〇〇さん死去 元トップスター"]), "訃報は対象外");
  assert.ok(F.checkNews(["〇〇容疑者を逮捕"]));
  assert.equal(F.checkNews(["〇〇が新ドラマで主演"]), null);
  assert.equal(F.normalizeName("石原 さとみ"), F.normalizeName("石原さとみ"));

  // 文章に、病気・別れ・事故などの悪い言葉を入れない
  const all = Object.values(W.PALACE).map((p) => p.theme + p.text).concat(Object.values(W.YEAR_NUMBER)).join("");
  for (const w of ["病", "別れ", "事故", "離婚", "破局", "死", "失", "凶", "注意", "トラブル", "ケガ", "怪我"]) {
    assert.ok(!all.includes(w), `悪い言葉「${w}」が入っている`);
  }
  assert.equal(Object.keys(W.PALACE).length, 9);

  // 2027年は九紫火星が中宮。本命星が九紫の人は中宮（節目の年）
  const r = W.readYear("1990-05-01", 2027);
  assert.equal(r.year, 2027);
  assert.ok(r.headline.includes("2027年は"));
  assert.equal(W.readYear("1982-06-01", 2027).palaceKey, "center"); // 1982年生まれ（立春以降）は九紫火星
});
