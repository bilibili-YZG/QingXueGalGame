// 用法：node tools/check-story.js  —— 按 index.html 的脚本顺序加载剧本，检查所有跳转标签是否存在
const fs=require('fs'),vm=require('vm'),path=require('path');
const root=path.join(__dirname,'..'),html=fs.readFileSync(path.join(root,'index.html'),'utf8');
const files=[...html.matchAll(/<script src="([^"]+)"><\/script>/g)].map(m=>m[1]).filter(f=>f!=='js/engine.js');
const code=files.map(f=>fs.readFileSync(path.join(root,f),'utf8')).join('\n')+`
;var miss=[];S.forEach(function(c){var l=c.k==='goto'||c.k==='if'?[c.l]:c.k==='choice'?c.opts.reduce(function(a,o){a.push(o.l);if(o.rnd)a.push(o.rnd[1]);return a},[]):[];l.forEach(function(x){if(!(x in L))miss.push(x)})});
var ue=S.filter(function(c){return c.k==='end'}).map(function(c){return c.id}).filter(function(v,i,a){return a.indexOf(v)===i});
this.__r={steps:S.length,missing:miss,caps:S.filter(function(c){return c.k==='cap'}).length,endsInStory:ue.length,endsNotRegistered:ue.filter(function(x){return !ENDINGS[x]}),endsNeverWritten:Object.keys(ENDINGS).filter(function(x){return ue.indexOf(x)<0}),endsNoSoft:Object.keys(ENDINGS).filter(function(x){return !ENDINGS[x].soft})};`;
const ctx={};vm.createContext(ctx);vm.runInContext(code,ctx);
console.log(JSON.stringify(ctx.__r));const r=ctx.__r;
process.exit(r.missing.length||r.endsNotRegistered.length||r.endsNeverWritten.length||r.endsNoSoft.length?1:0);
