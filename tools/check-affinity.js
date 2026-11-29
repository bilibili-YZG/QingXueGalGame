// 用法：node tools/check-affinity.js  —— 检查好感关卡（GATE）与分档选项（lt）：标签都存在、不会死循环，并演示低好感 / 负好感会走到哪里
const fs=require('fs'),vm=require('vm'),path=require('path');
const root=path.join(__dirname,'..'),html=fs.readFileSync(path.join(root,'index.html'),'utf8');
const files=[...html.matchAll(/<script src="([^"]+)"><\/script>/g)].map(m=>m[1]).filter(f=>f!=='js/engine.js'&&f!=='js/config.js');
const ctx={};vm.createContext(ctx);for(const f of files)vm.runInContext(fs.readFileSync(path.join(root,f),'utf8'),ctx,{filename:f});
const S=vm.runInContext('S',ctx),L=vm.runInContext('L',ctx),GT=vm.runInContext('GT',ctx);
let bad=0;const err=m=>{bad++;console.log('FAIL',m)};
// 1 标签存在
GT.forEach(g=>{if(L[g.l]===undefined)err('关卡入口标签不存在 '+g.l);if(L[g.r]===undefined)err('改道标签不存在 '+g.r)});
let ltN=0;S.forEach(c=>{if(c.k==='choice')c.opts.forEach(o=>{if(o.lt){ltN++;o.lt.forEach(x=>{if(L[x[1]]===undefined)err('分档标签不存在 '+x[1]+'（选项 '+o.t+'）')})}})});
// 2 走一遍：从关卡入口出发，按给定好感一路走，看终点
const GI={};GT.forEach(g=>{const k=L[g.l];if(k!==undefined)(GI[k]=GI[k]||[]).push(g)});
function walk(start,V){let i=start,n=0,seen=0;
  while(i!=null&&n++<6000){const c=S[i];if(!c)return{r:'断头',n};
    const gs=GI[i];if(gs&&(V.late||V.club)){const g=gs.find(g=>g.c(V));if(g){i=L[g.r];continue}}
    i++;
    switch(c.k){case 'say':if(typeof c.t==='function')c.t(V);break;case 'do':c.f(V);break;case 'goto':i=L[c.l];break;
      case 'if':if(c.f(V))i=L[c.l];break;case 'end':return{r:'END '+c.id,n};case 'choice':return{r:'选项',n};
      case 'fr':V.fr=(V.fr||0)+1;break;case 'mg':V.mg=0;break}}
  return{r:'死循环?',n}}
const mk=a=>({late:1,aff:a,club:'',neg:0,fr:0,pn:'我',pg:'m',sex:'b'});
console.log('关卡',GT.length,'个，分档选项',ltN,'个');
GT.forEach(g=>{
  const probe=[-30,-8,-5,0,10,20,30,40,50,70];const hit=probe.filter(a=>g.c(mk(a)));
  const lo=hit.length?hit[hit.length-1]:null;
  const r=hit.length?walk(L[g.l],mk(lo)):{r:'(探测值内不触发)'};   // 用“刚好触发”的最高好感值走，看低好感时下一站是哪里
  const r2=walk(L[g.l],mk(70));
  console.log((g.l+'            ').slice(0,14),'触发≤',lo,' 低好感→',r.r,' | 好感70→',r2.r);
  if(r.r==='死循环?'||r.r==='断头'||r2.r==='死循环?'||r2.r==='断头')err('走不通 '+g.l);
});
// 3 负好感关卡应该落在 e15
['af_neg_fr','af_neg_wk','af_worst'].forEach(l=>{const r=walk(L[l],mk(-8));console.log('负好感',l,'→',r.r)});
console.log(bad?('有 '+bad+' 处问题'):'ALL PASS');process.exit(bad?1:0);
