# 話題の人の運勢（毎日の手順）

いま話題の人の「1年の運勢」ページを作り、X・Threads・Instagram・Pinterest に投稿する仕組み。
今は Claude が手順を実行し、安定したら Codex に引き継ぐ。

## 毎日の手順

1. 話題の人を探す（ネット接続が必要）
   `node tools/wadai/fetch-trends.mjs --pick 2`
   - Googleトレンドの急上昇ワード → Wikidata で人物と生年月日を調べ、安全チェックを通った上位2人を `people.json` に追加する。
   - 候補と除外理由は `tools/wadai/candidates.json` に出る（公開されない）。
2. ページと投稿文・画像を作る
   ```
   node tools/wadai/generate.mjs
   python3 tools/wadai/card.py
   node tools/home/generate.mjs && node tools/line/cta.mjs && node tools/affiliate/inject.mjs && node tools/premium/visibility.mjs && node tools/seo/seo.mjs
   npm test && node tools/check-site.mjs
   ```
3. ブランチで確認してもらい、「公開OK」が出てから main にマージ（GitHub Actions が公開する）。
4. 公開されたのを確かめてから、`tools/wadai/out/posts-<id>.md` の文章と `out/cards/` の画像で投稿する。
   - X・Threads：文章のみ（リンク付き）
   - Instagram：`<id>-insta.png` ＋キャプション
   - Pinterest：`<id>-pin.png`、ボード「2027年の運勢」、タイトル・説明・リンク
5. 投稿したら `people.json` のその人の `status` を `"published"` にする。

## 安全ルール（変えないこと）

- 事件・訃報・病気・不祥事・私生活（交際・離婚など）で話題の人は占わない（`filter.mjs` の NG_NEWS）。
- 18歳未満・亡くなった人・政治家・皇族/王族・宗教者は対象外。
- 写真・似顔絵は使わない。文章は前向きなものだけ（`fortune.mjs` の PALACE・YEAR_NUMBER）。悪い出来事を予言しない。
- ページと投稿に「占いは楽しみのひとつ」「ご本人・所属事務所とは関係ありません」を必ず入れる。
- 迷う候補（ニュースの内容が分からない、同名の別人の可能性など）は使わずに飛ばす。
- 削除の依頼が来たら、その人を `people.json` から消して `wadai/<id>/` を削除し、すぐ公開する。
