const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const read = x => fs.readFileSync(x, 'utf8');
for (const [slug, n, words, link] of [
 ['kitsune',8,['白い狐','事実と推測','夢だけで'], '../jinja/'],
 ['zonbi',7,['逃げ切る','今日中','夢だけで'], '../oikakerareru/'],
 ['jinja',7,['鳥居','参拝','夢だけで'], '../kitsune/']
]) test(slug+'の場面別説明・関連リンク',()=>{
 const html=read('yume/'+slug+'/index.html');
 assert.equal([...html.matchAll(/<h3 id="s\d+">[^<]+<\/h3>/g)].length,n);
 for(let i=1;i<=n;i++) assert.match(html,new RegExp('href="#s'+i+'"'));
 for(const m of html.matchAll(/<h3 id="s\d+">[^<]+<\/h3>\s*<p>([^<]+)<\/p>/g)) assert.ok(m[1].length>=45, m[1]);
 for(const word of words) assert.ok(html.includes(word), word);
 assert.ok(html.includes('href="'+link+'"'));
});
test('宇宙盤の説明が実際の算出仕様と一致し、OGPも宇宙盤',()=>{
 const html=read('uchuban/index.html');
 for(const word of ['小さいほう','概算','線や点','4つの区分','相性の点数ではありません']) assert.ok(html.includes(word),word);
 assert.match(html,/<meta property="og:title" content="宇宙盤/);
 assert.match(html,/<meta property="og:description" content="[^"]*宇宙盤/);
 assert.ok(html.includes('href="#uchuban-form"'));
});
