"use strict";
const test = require("node:test");
const a = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const W = require("../assets/js/engines/wannyan.js");
const root = path.join(__dirname,"..");
function api() { return require("../assets/js/content/wannyan-today.js"); }
function box() {
  const map = new Map();
  return {map, getItem: k=>map.get(k)||null, setItem:(k,v)=>map.set(k,v), removeItem:k=>map.delete(k)};
}
test("96タイプ全て・12チーム×7曜日の具体的ヒント、同日同チーム再現",()=>{
 const A=api(), groups=new Map(), unique=new Set();
 for(const t of W.TYPES) {
  const texts=[];
  for(let i=0;i<7;i++){
   const now=new Date(Date.UTC(2026,11,27+i,3,0));
   const h=A.hintFor(t.slug, now);
   a.equal(h.slug,t.slug);a.equal(h.group,t.group.name);a.equal(h.name,t.name);
   a.ok(h.action.length>=18 && h.action.length<=110,t.slug);
   a.deepEqual(h,A.hintFor(t.slug,now));
   texts.push(h.action);
  }
  a.equal(new Set(texts).size,7);
  if(groups.has(t.beastId)) a.deepEqual(groups.get(t.beastId),texts);
  groups.set(t.beastId,texts); texts.forEach(x=>unique.add(x));
 }
 a.equal(groups.size,12);a.equal(unique.size,84);
});
test("日付は閲覧端末のタイムゾーンに関係なくJST深夜で切り替わる",()=>{
 const A=api(), slug=W.TYPES[0].slug;
 const x=A.hintFor(slug,new Date("2026-12-31T14:59:59Z"));
 const y=A.hintFor(slug,new Date("2026-12-31T15:00:00Z"));
 a.equal(x.date,"2026-12-31");a.equal(y.date,"2027-01-01");a.notEqual(x.action,y.action);
 a.equal(A.hintFor(slug,new Date("2027-01-07T15:00:00Z")).action,y.action); // weekly rotation explicitly disclosed
});
test("初期読込みは書込みなし、明示保存はタイプIDだけ、共有生年月日は変更せず解除",()=>{
 const A=api(), s=box();s.map.set("uranai-karute:profile","fixture-other-feature");
 a.equal(A.loadType(s),null);a.equal(s.map.size,1);
 a.equal(A.saveType(s,"shiba"),true);
 a.equal(s.map.get(A.KEY),"shiba");a.equal(s.map.size,2);
 a.equal(A.loadType(s),"shiba");a.equal(A.clearType(s),true);
 a.equal(A.loadType(s),null);a.equal(s.map.get("uranai-karute:profile"),"fixture-other-feature");
});
test("任意文字列・プロトタイプ名・生年月日オブジェクト・旧データを受理しない",()=>{
 const A=api(),s=box();
 for(const bad of ["__proto__","constructor","../../","<script>", "1992-01-21", {slug:"shiba",birthDate:"fixture"}, "",null]){
  a.equal(A.saveType(s,bad),false);a.equal(A.hintFor(bad),null);a.equal(s.map.size,0);
 }
 s.map.set(A.KEY,"1992-01-21");a.equal(A.loadType(s),null);
 const broken={getItem(){throw Error()},setItem(){throw Error()},removeItem(){throw Error()}};
 a.equal(A.loadType(broken),null);a.equal(A.saveType(broken,"shiba"),false);a.equal(A.clearType(broken),false);
 a.equal(A.loadType(null),null);
});
test("TOPと両生成元に保存済みタイプへの導線、結果ページ内に日替りカード・保存解除UI",()=>{
 const files = ["index.html","tools/daily/generate.mjs"].map(f=>fs.readFileSync(path.join(root,f),"utf8"));
 files.forEach(h=>a.match(h,/href="wannyan\/#wn-today"/));
 const page=fs.readFileSync(path.join(root,"wannyan/index.html"),"utf8");
 const gen=fs.readFileSync(path.join(root,"tools/wannyan/generate.mjs"),"utf8");
 for(const h of [page,gen]){
  a.match(h,/id="wn-today"/);a.match(h,/wannyan-today\.js/);a.match(h,/タイプだけ/);a.match(h,/毎週/);
 }
 const js=fs.readFileSync(path.join(root,"assets/js/pages/wannyan-page.js"),"utf8");
 a.match(js,/saveType\(.*\.slug/);a.match(js,/clearType\(/);a.match(js,/hintFor\(/);
});

test("診断→明示保存→別画面再訪→解除を実ページJSで再現（模擬DOM）",()=>{
 const vm = require("node:vm"), A=api(), store=box();
 const pageScript=fs.readFileSync(path.join(root,"assets/js/pages/wannyan-page.js"),"utf8");
 const birth={year:1992,month:1,day:21};
 class N {
  constructor(tag,props,kids){this.tag=tag;this.props=props||{};this.kids=kids||[];this.listeners={};this.hidden=false;this.textContent="";}
  appendChild(n){this.kids.push(n);}
  getAttribute(k){return this.props[k]||"";}
  addEventListener(k,fn){this.listeners[k]=fn;}
  querySelector(){return {};}
  focus(){this.focused=true;}
 }
 function mounted(storage) {
   const els = {"wannyan-form":new N("form"),"wannyan-result":new N("div"),"wn-today-body":new N("div"),"wn-today-status":new N("p")};
   els["wannyan-result"].hidden=true;
   const doc={getElementById:k=>els[k],readyState:"complete",addEventListener(){}};
   const h=(tag,props,...kids)=>new N(tag,props,kids.flat(Infinity).filter(x=>x!==null));
   const session={document:doc, localStorage:storage, Karute:{dom:{h,clear:n=>{n.kids=[]},scrollTo(){}},BirthDateField:{mount:()=>({read:()=>({ok:true,value:birth}),commit(){}})}},KaruteContent:{wannyanToday:A,seijuTypes:require("../assets/js/content/seiju-types.js")},KaruteEngines:{wannyan:W},addEventListener(){}};
   session.self=session;vm.runInNewContext(pageScript,session);
   return els;
 }
 function walk(n){return n instanceof N ? [n,...n.kids.flatMap(walk)] : [];}
 function text(n){return n instanceof N?n.textContent+n.kids.map(text).join(""):String(n||"");}
 function button(n,label){return walk(n).find(x=>x.tag==="button" && text(x)===label);}
 function submit(els){els["wannyan-form"].listeners.submit({preventDefault(){}});}
 const one=mounted(store);a.match(text(one["wn-today-body"]),/まだタイプを保存していません/);
 submit(one);a.equal(one["wannyan-result"].hidden,false);a.equal(store.map.size,0);
 a.match(text(one["wannyan-result"]),/今日の小さな行動ヒント/);
 button(one["wannyan-result"],"このタイプだけを端末に保存").props.onclick();
 a.equal(store.map.get(A.KEY),W.calculateWannyan(birth).type.slug);a.equal(store.map.size,1);
 const two=mounted(store);a.match(text(two["wn-today-body"]),new RegExp(W.calculateWannyan(birth).type.name));
 button(two["wn-today-body"],"保存したタイプを消す").props.onclick();
 a.equal(store.map.size,0);a.match(text(two["wn-today-status"]),/消しました/);
 a.equal(two["wn-today-status"].focused,true);
 const blocked=mounted(null);submit(blocked);
 button(blocked["wannyan-result"],"このタイプだけを端末に保存").props.onclick();
 a.match(text(blocked["wannyan-result"]),/保存できませんでした/);
});
