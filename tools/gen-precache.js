// 用法：node tools/gen-precache.js —— 生成 precache.json（外壳文件 + 素材清单），并把 sw.js 的 VERSION 更新为内容哈希。
// 同时把 js/engine.js 里的 XYL_BUILD 盖戳为同一版本（素材 URL 的 ?v= 参数用）；算哈希时先把这一行按空值归一化，避免自引用导致版本永远对不上。
// 每次改过 html / css / js / 素材之后都要运行一次，已安装的玩家下次联网打开时才会拿到新版本。
const fs=require('fs'),path=require('path'),crypto=require('crypto');
const root=path.join(__dirname,'..');
const walk=d=>fs.readdirSync(path.join(root,d),{withFileTypes:true}).flatMap(e=>e.isDirectory()?walk(d+'/'+e.name):[d+'/'+e.name]);
const shell=['./','index.html','manifest.webmanifest',...walk('css'),...walk('js'),...walk('icons')];
const assets=[...walk('assets'),...walk('audio')].map(u=>({u,s:fs.statSync(path.join(root,u)).size})).filter(x=>x.s>0);
const h=crypto.createHash('sha1');shell.filter(f=>f!=='./').forEach(f=>{let buf=fs.readFileSync(path.join(root,f));if(f==='js/engine.js')buf=Buffer.from(buf.toString('utf8').replace(/var XYL_BUILD='[^']*';/,"var XYL_BUILD='';"),'utf8');h.update(buf)});
assets.forEach(a=>h.update(a.u+':'+a.s));
const version=h.digest('hex').slice(0,10);
fs.writeFileSync(path.join(root,'precache.json'),JSON.stringify({version,shell,assets,bytes:assets.reduce((n,a)=>n+a.s,0)}));
const sw=fs.readFileSync(path.join(root,'sw.js'),'utf8').replace(/const VERSION='[^']*';/,"const VERSION='"+version+"';");
fs.writeFileSync(path.join(root,'sw.js'),sw);
const eng=fs.readFileSync(path.join(root,'js/engine.js'),'utf8').replace(/var XYL_BUILD='[^']*';/,"var XYL_BUILD='"+version+"';");
fs.writeFileSync(path.join(root,'js/engine.js'),eng);
console.log('precache.json',shell.length,'个外壳文件,',assets.length,'个素材,',(assets.reduce((n,a)=>n+a.s,0)/1048576).toFixed(1)+'MB, version',version);
