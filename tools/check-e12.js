// 用法：node tools/check-e12.js —— 确定性检查豆浆铺线收束处的结局分流（e12 / e14 / e10 / e11 / e15），防止隐藏结局被别的结局抢走
const fs=require('fs'),vm=require('vm'),path=require('path');
const root=path.join(__dirname,'..'),html=fs.readFileSync(path.join(root,'index.html'),'utf8');
const files=[...html.matchAll(/<script src="([^"]+)"><\/script>/g)].map(m=>m[1]).filter(f=>f!=='js/engine.js'&&f!=='js/config.js');
const ctx={};vm.createContext(ctx);for(const f of files)vm.runInContext(fs.readFileSync(path.join(root,f),'utf8'),ctx,{filename:f});
const S=vm.runInContext('S',ctx),L=vm.runInContext('L',ctx);
function walk(V,from){let i=L[from],n=0;while(i!=null&&n++<500){const c=S[i++];if(!c)break;
  switch(c.k){case 'do':c.f(V);break;case 'goto':i=L[c.l];break;case 'if':if(c.f(V))i=L[c.l];break;case 'end':return c.id}}return null}
const base=()=>({pn:'我',pg:'m',sex:'g',club:'soy',aff:70,sea:1,bake:1,grind:1,ticket:1,fr:4,stall:1,mgt:10,rain:1,neg:0,seen:{},swp:{}});
const cases=[
 ['全部回忆齐 + 零裂痕 + 雨天共伞（完美玩家）→ e12',{},'e12'],
 ['全部回忆齐，但雨天没共伞 → e12',{rain:0},'e12'],
 ['全部回忆齐，有一道裂痕 → e12',{neg:1},'e12'],
 ['缺“看海约定”，其余完美 → e14',{sea:0},'e14'],
 ['缺“奶油卷”，其余完美 → e14',{bake:0},'e14'],
 ['缺回忆且有裂痕，好感够 → e10',{sea:0,neg:1},'e10'],
 ['好感不足 → e11',{aff:20,sea:0,neg:1,mgt:0,fr:0,stall:0},'e11'],
 ['裂痕过多 → e15',{neg:9},'e15'],
];
let fails=0;
for(const [name,o,want] of cases){const got=walk(Object.assign(base(),o),'cb_end');const ok=got===want;if(!ok)fails++;console.log((ok?'PASS ':'FAIL ')+name+'  → '+got+(ok?'':'（期望 '+want+'）'))}
console.log(fails?'FAILED '+fails:'ALL PASS');process.exit(fails?1:0);
