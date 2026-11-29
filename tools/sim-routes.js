// 用法：node tools/sim-routes.js [次数]  —— 用「最优 / 随机 / 最差」三种选法随机跑完整剧本，统计社团走向与结局分布
const fs=require('fs'),vm=require('vm'),path=require('path');
const root=path.join(__dirname,'..'),html=fs.readFileSync(path.join(root,'index.html'),'utf8');
const files=[...html.matchAll(/<script src="([^"]+)"><\/script>/g)].map(m=>m[1]).filter(f=>f!=='js/engine.js'&&f!=='js/config.js');
const ctx={};vm.createContext(ctx);
for(const f of files)vm.runInContext(fs.readFileSync(path.join(root,f),'utf8'),ctx,{filename:f});
const S=vm.runInContext('S',ctx),L=vm.runInContext('L',ctx);
const TOP=vm.runInContext('SOY_TOP',ctx),AFF_MAX=72,N=+process.argv[2]||2000;
function clone(V){return JSON.parse(JSON.stringify(V))}
function gain(o,V){const t=clone(V);if(o.f)o.f(t);return (t.aff||0)-(V.aff||0)}
function run(policy){
  const V={pn:'我',pg:Math.random()<.5?'m':'f',sex:'b'};let i=L.start,steps=0,club='',affAtClub=null;
  while(i!=null&&steps++<20000){
    const c=S[i];if(!c)break;i++;
    switch(c.k){
      case 'say':if(typeof c.t==='function')c.t(V);break;
      case 'do':c.f(V);if(V.aff>AFF_MAX)V.aff=AFF_MAX;break;
      case 'ts':V.sex='g';break;case 'unts':V.sex='b';break;
      case 'swp':V.swp=V.swp||{};V.swp[c.id]=c.on?1:0;break;
      case 'fr':V.frl=V.frl||{};if(!V.frl[c.n]){V.frl[c.n]=1;V.fr=(V.fr||0)+1}break;
      case 'mg':V.mg=(policy==='best'||policy==='soyhi'||(policy==='soymix'&&V.club!=='soy'))?c.n:(policy==='worst'||policy==='soylo')?0:Math.floor(Math.random()*(c.n+1));V.mgt=(V.mgt||0)+V.mg;
        {const bo=V.mg>=c.n-1?3:V.mg>=3?2:V.mg>=2?1:0;V.aff+=bo;if(V.aff>AFF_MAX)V.aff=AFF_MAX}break;
      case 'goto':i=L[c.l];break;
      case 'if':if(c.f(V))i=L[c.l];break;
      case 'choice':{
        let list=c.opts.filter(o=>!o.show||o.show(V));
        if(c.max&&list.length>c.max)list=list.slice(0,c.max);
        let o;
        const mix=policy==='soymix'&&V.club==='soy';
        const forceSoy=policy.startsWith('soy')&&list.find(x=>x.l==='club_soy');
        if(forceSoy)o=forceSoy;
        else if(mix){const g=list.map(x=>gain(x,V)),m=Math.min(...g),c=list.filter((x,k)=>g[k]===m);o=c[Math.floor(Math.random()*c.length)]}
        else if(policy==='soyhi'||policy==='soymix'||policy==='soylo'){const g=list.map(x=>gain(x,V));let c=list.filter((x,k)=>policy!=='soylo'?g[k]>=0:g[k]<=0);if(!c.length)c=list;o=c[Math.floor(Math.random()*c.length)]}
        else if(policy==='random'||policy==='soyrand')o=list[Math.floor(Math.random()*list.length)];
        else{const g=list.map(x=>gain(x,V));const m=policy==='best'?Math.max(...g):Math.min(...g);const cand=list.filter((x,k)=>g[k]===m);o=cand[Math.floor(Math.random()*cand.length)]}
        if(o.f)o.f(V);if(V.aff>AFF_MAX)V.aff=AFF_MAX;
        if(o.l==='club_drama'||o.l==='club_occult'||o.l==='club_soy'){club=o.l.slice(5);affAtClub=V.aff}
        let tg=o.l;if(o.rnd&&Math.random()<o.rnd[0])tg=o.rnd[1];
        i=L[tg];break}
      case 'end':return {end:c.id,club:V.club||club,aff:V.aff,affAtClub,V};
    }
  }
  return {end:'LOOP',club,aff:V.aff,affAtClub};
}
const POL=process.argv[3]?process.argv[3].split(','):['best','random','worst'];
for(const p of POL){
  const E={},C={},F={};let sum=0,sumC=0,nC=0;
  for(let k=0;k<N;k++){const r=run(p);if(r.end==='e10'&&r.V&&r.V.club==='soy'){const v=r.V;F.n=(F.n||0)+1;[['aff>=TOP',v.aff>=TOP],['sea',v.sea==1],['bake',v.bake==1],['grind',v.grind==1],['ticket',v.ticket>=1],['fr>=4',v.fr>=4],['stall',v.stall==1],['mgt>=10',v.mgt>=10]].forEach(([k,ok])=>{if(ok)F[k]=(F[k]||0)+1});if(v.aff>=TOP)F['好感够']=(F['好感够']||0)+1}E[r.end]=(E[r.end]||0)+1;C[r.club||'(none)']=(C[r.club||'(none)']||0)+1;sum+=r.aff;if(r.affAtClub!=null){sumC+=r.affAtClub;nC++}}
  const pct=o=>Object.keys(o).sort().map(k=>k+':'+(100*o[k]/N).toFixed(0)+'%').join(' ');
  console.log('['+p+'] 选社团时平均好感 '+(nC?(sumC/nC).toFixed(1):'-')+' | 社团 '+pct(C));
  console.log('      结局 '+pct(E)+'  | e11 次数: '+(E.e11||0)+' / e12 次数: '+(E.e12||0)+' / 豆浆铺局数: '+(C.soy||0));
  if(F.n)console.log('      e10 局中 e12 各条件满足率: '+Object.keys(F).filter(k=>k!=='n').map(k=>k+' '+(100*F[k]/F.n).toFixed(0)+'%').join('  '));
}
