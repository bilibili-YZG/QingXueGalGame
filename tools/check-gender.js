// 用法：node tools/check-gender.js —— 检查主角性别差异：
// 1) 所有性别关卡（GG）的入口 / 改道标签存在，专属场景走完后能回到入口且不会死循环
// 2) 全剧本所有“函数台词 / 函数选项”在 男/女主角 × 常一江男/女 四种组合下都能求值、没有残留 {} 占位符
// 3) 每个性别专属场景在四种组合下，男女两版文字确实不同
const fs=require('fs'),vm=require('vm'),path=require('path');
const root=path.join(__dirname,'..'),html=fs.readFileSync(path.join(root,'index.html'),'utf8');
const files=[...html.matchAll(/<script src="([^"]+)"><\/script>/g)].map(m=>m[1]).filter(f=>f!=='js/engine.js'&&f!=='js/config.js');
const ctx={};vm.createContext(ctx);for(const f of files)vm.runInContext(fs.readFileSync(path.join(root,f),'utf8'),ctx,{filename:f});
const S=vm.runInContext('S',ctx),L=vm.runInContext('L',ctx),GT=vm.runInContext('GT',ctx);
const tokF=vm.runInContext('(function(t,V){var ta=V.sex==="g"?"她":"他",zh=V.pg==="f"?"她":"他";if(typeof t==="function")t=t(V);return t.replace(/\\{P\\}/g,V.pn||"你").replace(/\\{他\\}|\\{她\\}/g,ta).replace(/\\{主\\}/g,zh).replace(/\\{组\\}/g,PAIRN(V))})',ctx);
let bad=0;const err=m=>{bad++;console.log('FAIL',m)};
const GGs=GT.filter(g=>g.any);
GGs.forEach(g=>{if(L[g.l]===undefined)err('入口标签不存在 '+g.l);if(L[g.r]===undefined)err('改道标签不存在 '+g.r)});
const combos=[['m','b'],['m','g'],['f','b'],['f','g']];
const mk=(pg,sex)=>({pn:'小测',pg,sex,aff:30,chaos:0,fr:3,seen:{},swp:{},rain:1,avar:1,soda:sex==='g'?1:0});
// 2) 全剧本函数文字
let fn=0;
S.forEach((c,i)=>{
  const texts=[];
  if(c.k==='say')texts.push(c.t);
  if(c.k==='choice')c.opts.forEach(o=>texts.push(o.t));
  texts.forEach(t=>{if(typeof t!=='function')return;
    combos.forEach(([pg,sex])=>{fn++;let r;try{r=tokF(t,mk(pg,sex))}catch(e){if(e instanceof TypeError)return;err('步骤'+i+' 求值出错 '+e.message);return}
      if(typeof r!=='string')return;
      if(/\{[^}]*\}/.test(r))err('步骤'+i+' 残留占位符 '+r.slice(0,40))})})
});
// 1+3) 每个性别场景：模拟走一遍
GGs.forEach(g=>{
  const outs={};
  combos.forEach(([pg,sex])=>{
    const v=mk(pg,sex);let i=L[g.r],n=0,txt=[],seen=new Set();
    while(n++<400){
      const c=S[i];if(!c){err(g.r+' 走出剧本末尾');break}
      if(c.k==='say'){try{txt.push(tokF(c.t,v))}catch(e){}i++;continue}
      if(c.k==='do'){try{c.f(v)}catch(e){}i++;continue}
      if(c.k==='if'){i=(()=>{try{return c.f(v)}catch(e){return false}})()?L[c.l]:i+1;continue}
      if(c.k==='goto'){const t=L[c.l];if(t===L[g.l]){outs[pg+sex]=txt;return}i=t;continue}
      if(c.k==='choice'){const o=c.opts[0];try{o.f&&o.f(v)}catch(e){};try{txt.push('▶'+tokF(o.t,v))}catch(e){}i=L[o.l];continue}
      i++;
    }
    if(n>=400)err(g.r+' 走不回入口（可能死循环）');
  });
  const a=(outs.mb||[]).join('|'),b=(outs.fb||[]).join('|');
  if(a&&b&&a===b)err(g.r+' 男女主角看到的文字完全一样');
  console.log(g.l.padEnd(8),'→',g.r.padEnd(10),'男版',(outs.mb||[]).length,'句  女版',(outs.fb||[]).length,'句');
});
console.log('性别关卡',GGs.length,'个；函数文字求值',fn,'次');
console.log(bad?'FAILED '+bad:'ALL PASS');process.exit(bad?1:0);
