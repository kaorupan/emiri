/*
 * 星のわんにゃん占い：診断ページ（/wannyan/）
 *   生年月日 → engines/wannyan.js でタイプを判定 → 結果を描く。生年月日はサーバーに送らない。
 */
(function (root) {
  "use strict";
  var Karute = root.Karute;
  var h = Karute.dom.h;
  var NAME = "星のわんにゃん占い";
  var EL = { "木": "伸びる力", "火": "照らす力", "土": "育む力", "金": "磨く力", "水": "めぐる力" };

  function picture(t, images) {
    if (images.indexOf(t.slug) >= 0) return h("img", { class: "wn-photo wn-lg", src: "../assets/img/wannyan/" + t.slug + ".webp", width: "480", height: "480", alt: t.name + "のイメージ" });
    return h("span", { class: "wn-photo wn-lg wn-ph wn-ph-" + t.kind, role: "img", "aria-label": t.name },
      h("span", { class: "wn-ph-emoji", "aria-hidden": "true" }, t.kind === "dog" ? "🐶" : "🐱"),
      h("span", { class: "wn-ph-name" }, t.breed));
  }

  var today = root.KaruteContent.wannyanToday;
  function storage() { try { return root.localStorage; } catch (e) { return null; } }
  function hintNode(slug) {
    var tip = today.hintFor(slug);
    return h("div", { class: "wn-hint" },
      h("p", { class: "wn-hint-date" }, tip.date + "（" + tip.weekday + "）日本時間"),
      h("p", { class: "wn-hint-type" }, tip.name + " · " + tip.group),
      h("p", { class: "wn-hint-action" }, tip.action));
  }
  function showSaved() {
    if (!today) return;
    var body = document.getElementById("wn-today-body");
    if (!body) return;
    var slug = today.loadType(storage());
    var status = document.getElementById("wn-today-status");
    Karute.dom.clear(body);
    if (!slug) {
      body.appendChild(h("p", null, "まだタイプを保存していません。診断結果から任意で保存すると、次回ここから読めます。"));
      body.appendChild(h("a", { href: "#wannyan-form" }, "自分のタイプを診断する ↓"));
      return;
    }
    body.appendChild(hintNode(slug));
    var clear = h("button", { type: "button", class: "btn btn-ghost", onclick: function () {
      var ok = today.clearType(storage());
      status.textContent = ok ? "保存したタイプを消しました。" : "保存を解除できませんでした。ブラウザの設定をご確認ください。";
      if (ok) { showSaved(); status.focus(); }
    } }, "保存したタイプを消す");
    body.appendChild(h("div", { class: "wn-actions" }, h("a", { class: "btn btn-ghost", href: slug + "/" }, "タイプをくわしく見る"), clear));
  }
  function resultHint(t) {
    var status = h("p", { role: "status", class: "wn-type-status" });
    var save = h("button", { type: "button", class: "btn btn-ghost", onclick: function () {
      var ok = today.saveType(storage(), t.slug);
      status.textContent = ok ? "タイプだけを保存しました。次回は上の「わたしの今日のヒント」から読めます。" : "このブラウザではタイプを保存できませんでした。診断結果はこのまま読めます。";
      if (ok) showSaved();
    } }, "このタイプだけを端末に保存");
    return h("section", { class: "wn-today-inline", "aria-labelledby": "wn-result-tip-title" },
      h("h3", { id: "wn-result-tip-title" }, "今日の小さな行動ヒント"),
      hintNode(t.slug), h("p", { class: "wn-hint-note" }, "同じチームの8タイプに共通する、曜日ごとの行動例です。未来を予測するものではありません。合わなければ無理に試さなくて大丈夫。"),
      h("div", { class: "wn-actions" }, save, h("a", { class: "btn btn-ghost", href: "#wn-today" }, "保存タイプを確認・解除")),
      h("p", { class: "wn-hint-note" }, "生年月日ではなくタイプIDだけをこのブラウザに任意保存します。"),
      status);
  }

  function render(box, r, images) {
    var t = r.type, types = root.KaruteContent.seijuTypes;
    var el = types.ELEMENTS[r.element.name];
    var mates = root.KaruteEngines.wannyan.TYPES.filter(function (x) { return x.beastId === t.beastId && x !== t; });
    // シェア文：タイプ名・合言葉・チーム名入り。リンク先はタイプ別ページ（キャラ画像のOGPカードが出る）
    var share = "わたしは「" + t.name + "」タイプ（" + t.group.name + "）でした" + (t.kind === "dog" ? "🐶" : "🐱")
      + "\n合言葉は「" + t.motto + "」\nあなたは96タイプのどの子？ #" + NAME
      + "\nhttps://emiri-uranai.com/wannyan/" + t.slug + "/";
    Karute.dom.clear(box);
    box.appendChild(h("section", { class: "card wn-card", "aria-labelledby": "wn-result-title" },
      h("div", { class: "wn-hero" },
        picture(t, images),
        h("div", null,
          h("p", { class: "eyebrow" }, (t.kind === "dog" ? "DOG" : "CAT") + " · No." + String(t.index + 1).padStart(2, "0")),
          h("h2", { id: "wn-result-title", class: "wn-name" }, "あなたは「" + t.name + "」タイプ"),
          h("p", { class: "wn-motto" }, "「" + t.motto + "」"),
          h("p", { class: "wn-team" }, t.group.name + "（" + t.beastName + "のなかま）"))),
      today ? resultHint(t) : null,
      h("div", { class: "prose" },
        h("h3", null, "性格"), h("p", null, t.persona),
        h("h3", null, "強み"), h("p", null, t.strength),
        h("h3", null, "弱点"), h("p", null, t.weakness),
        h("h3", null, "恋愛"), h("p", null, t.love + " " + t.period.love + " " + t.moon.love),
        h("h3", null, "仕事"), h("p", null, t.work + " " + t.period.work + " " + t.moon.work),
        h("h3", null, "あなたに宿る元素：" + el.name + "（" + EL[el.name] + "）"), h("p", null, el.text),
        h("h3", null, "生まれた日の空"),
        h("p", null, r.input.year + "年" + r.input.month + "月" + r.input.day + "日は、" + t.period.name + "（" + t.period.range + "）で、月は" + t.moon.name + "（月齢 約" + r.moonAge + "）。" + t.period.trait + " " + t.moon.trait),
        r.nearBoundary ? h("p", { class: "notice" }, "生まれた日が、時期や月の形の変わり目に近い日です。生まれた時刻によっては「" + r.neighbors.map(function (x) { return x.name; }).join("」「") + "」タイプの性質もあわせ持つかもしれません。") : null,
        r.precision === "estimated" ? h("p", { class: "kyusei-meta" }, "1800〜2100年以外の生まれは、天体の位置を推定で計算しています。") : null,
        h("h3", null, t.group.name + "の過ごし方"), h("p", null, t.group.life),
        h("h3", null, "つまずいたときのリフレッシュ"), h("p", null, t.group.refresh)),
      h("div", { class: "wn-actions" },
        h("a", { class: "btn", href: "https://line.me/R/share?text=" + encodeURIComponent(share), target: "_blank", rel: "noopener", "data-track": "share_click", "data-target": "line", "data-position": "result" }, "LINEで結果を送る"),
        h("a", { class: "btn btn-ghost", href: "https://x.com/intent/post?text=" + encodeURIComponent(share), target: "_blank", rel: "noopener", "data-track": "share_click", "data-target": "x", "data-position": "result" }, "Xでシェア"),
        h("a", { class: "btn btn-ghost", href: t.slug + "/" }, "このタイプをくわしく見る"),
        h("a", { class: "btn btn-ghost", href: "aisho/" }, "気になる人との相性を見る"),
        h("a", { class: "btn btn-ghost", href: "../seiju/" }, "星獣カルテ（" + t.beastName + "）でも見る")),
      h("p", { class: "wn-more" }, h("a", { href: "../powerstone/", "data-track": "related_click", "data-target": "powerstone", "data-position": "result" }, "同じ生年月日で、あなたの守護石（パワーストーン）も見る →")),
      h("h3", { class: "wn-subhead" }, t.group.name + "のなかま"),
      h("ul", { class: "wn-grid" }, mates.map(function (x) {
        return h("li", null, h("a", { href: x.slug + "/" },
          images.indexOf(x.slug) >= 0 ? h("img", { class: "wn-photo wn-sm", src: "../assets/img/wannyan/" + x.slug + ".webp", width: "160", height: "160", alt: "", loading: "lazy" })
            : h("span", { class: "wn-photo wn-sm wn-ph wn-ph-" + x.kind, "aria-hidden": "true" }, h("span", { class: "wn-ph-emoji" }, x.kind === "dog" ? "🐶" : "🐱")),
          h("span", null, x.name)));
      }))
    ));
    box.hidden = false;
    Karute.dom.scrollTo ? Karute.dom.scrollTo(box) : box.scrollIntoView();
  }

  function init() {
    var form = document.getElementById("wannyan-form");
    var box = document.getElementById("wannyan-result");
    if (!form || !box) return;
    showSaved();
    root.addEventListener("pageshow", showSaved);
    document.addEventListener("visibilitychange", function () { if (!document.hidden) showSaved(); });
    root.addEventListener("storage", function (e) { if (today && (e.key === today.KEY || e.key === null)) showSaved(); });
    var images = (box.getAttribute("data-images") || "").split(",").filter(Boolean);
    var field = Karute.BirthDateField.mount(form.querySelector("[data-birthdate='wannyan']"), { idPrefix: "wannyan", legend: "あなたの生年月日", useProfile: true });
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var res = field.read();
      if (!res.ok) return;
      field.commit(res.value);
      render(box, root.KaruteEngines.wannyan.calculateWannyan(res.value), images);
    });
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})(typeof self !== "undefined" ? self : this);
