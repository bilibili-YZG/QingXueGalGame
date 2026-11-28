const fs=require('fs'),vm=require('vm');
const root='C:/Users/张宁昊/Documents/GitHub/QingXueGalGame';
const html=fs.readFileSync(root+'/index.html','utf8');
const blocks=[...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m=>m[1]);
const ctx={module:{exports:{}},console};vm.createContext(ctx);vm.runInContext(blocks[1],ctx);
const S=ctx.S;
// 估算文字行数：立绘对话框宽 1092px，27px 字 + .04em 字距；3 行上限
const perLine=Math.floor(1092/(27*1.04));
const mobPerLine=Math.floor((1280-56-80)/(33*1.04));
function wcp(t){let w=0;for(const ch of t)w+=/[\x00-\xff]/.test(ch)?0.5:1;return w}
const over=[],overMob=[];
S.forEach((c,i)=>{if(c.k!=='say')return;let t=c.t;
 if(typeof t==='function'){ // 取两个性别分支里较长的
   t=['m','f'].map(pg=>String(t({pg:pg,sex:'g',pn:'林北辰'})||'')).sort((a,b)=>b.length-a.length)[0];
 }
 const w=wcp(t);
 if(w>perLine*3)over.push({i,w,t});
 if(w>mobPerLine*3)overMob.push({i,w,t});
});
console.log('每行约',perLine,'字，3 行上限',perLine*3,'字当量');
console.log('桌面模式超出 3 行的台词:',over.length);
over.slice(0,10).forEach(o=>console.log('  idx',o.i,'宽',o.w,o.t.slice(0,60)));
console.log('手机模式(.mob)超出 3 行的台词:',overMob.length);
overMob.slice(0,10).forEach(o=>console.log('  idx',o.i,'宽',o.w,o.t.slice(0,60)));
// 最长的几条
const all=S.filter(c=>c.k==='say').map(c=>{let t=c.t;if(typeof t==='function')t=t({pg:'m',sex:'g',pn:'林北辰'});return {i:S.indexOf(c),w:wcp(String(t)),t:String(t)}}).sort((a,b)=>b.w-a.w);
console.log('最长的 5 条:');all.slice(0,5).forEach(o=>console.log('  idx',o.i,'宽',o.w,o.t));