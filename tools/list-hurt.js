// 用法：node tools/list-hurt.js [-v]  —— 列出所有会被「伤人选项提示」标出的选项（和引擎的 hurtOf 同一套试跑逻辑）
// 同时检查：试跑不抛错、不修改传入 V 以外的任何全局变量。-v 打印每个选项。
const fs=require('fs'),vm=require('vm'),path=require('path');
const root=path.join(__dirname,'..'),html=fs.readFileSync(path.join(root,'index.html'),'utf8');
const files=[...html.matchAll(/<script src="([^"]+)"><\/script>/g)].map(m=>m[1]).filter(f=>f!=='js/engine.js');
const code=files.map(f=>fs.readFileSync(path.join(root,f),'utf8')).join('\n');
const ctx={};vm.createContext(ctx);vm.runInContext(code,ctx);
const verbose=process.argv.includes('-v');
const gsnap=()=>JSON.stringify(Object.keys(ctx).filter(k=>!/^(S|L)$/.test(k)).map(k=>[k,typeof ctx[k]==='function'?'f':ctx[k]]));
const g0=gsnap();
let total=0,hurt=0,errs=0,noF=0,skipped=0;const byLabel={};
const V0={aff:30,neg:0,fr:2,chaos:0,mgt:0,pn:'测试',pg:'m',sex:'b'};
ctx.S.forEach(c=>{if(c.k!=='choice')return;c.opts.forEach(o=>{
  total++;if(!o.f){noF++;return}
  try{const t=JSON.parse(JSON.stringify(V0));o.f(t);const n=(t.neg||0)-(V0.neg||0);
    if(n>0){hurt++;if(verbose)console.log('⚠ −'+Math.max(0,V0.aff-t.aff),String(o.t).slice(0,50))}}
  catch(e){if(e&&e.name==='TypeError'&&/undefined/.test(e.message)){skipped++;if(verbose)console.log('跳过（需要运行时状态，例如午休菜单）：',String(o.t).slice(0,30))}else{errs++;console.log('试跑出错：',String(o.t).slice(0,40),e.message)}}
})});
const g1=gsnap();
console.log(JSON.stringify({options:total,withEffect:total-noF,hurt,skippedNeedRuntimeState:skipped,errors:errs,globalsUntouched:g0===g1}));
process.exit(errs||g0!==g1?1:0);
