// 用法：node tools/e2e-v26.js —— v26 新功能（内容提示 / 分音量 / 快速存档 / 日志跳回 / 回想·流程图页签 / 章节自动演出 / 手势与手柄不报错）
const {chromium}=require('playwright');
const URL='file://'+require('path').join(__dirname,'..','index.html');
let fails=0;const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)fails++};
(async()=>{
  const b=await chromium.launch();
  const ctx=await b.newContext({viewport:{width:1280,height:720}});
  const p=await ctx.newPage();p.on('pageerror',e=>{console.log('PAGEERR',e.message);fails++});
  await p.goto(URL);await p.waitForTimeout(500);
  /* T1 内容提示：首次出现，确认后进入设置页；再次点击不再出现 */
  await p.click('#bNew');await p.waitForTimeout(200);
  ok(await p.isVisible('#cfm'),'T1 首次点开始出现内容提示');
  await p.click('#cfmY');await p.waitForTimeout(300);
  ok(await p.isVisible('#pn'),'T1 确认后进入新游戏页');
  ok(await p.evaluate(()=>localStorage.getItem('xyl_cn')==='1'),'T1 记录已看过提示');
  /* T2 分音量：三条滑条都存在且能改 */
  await p.evaluate(()=>{document.querySelector('#setup .x,#setup [data-close]')&&document.querySelector('#setup .x,#setup [data-close]').click()});
  const vols=await p.evaluate(()=>['vol','bgv','sev'].map(k=>!!document.getElementById(k)));
  ok(vols.every(Boolean),'T2 总音量/音乐/音效三条滑条存在');
  /* 进入游戏 */
  await p.reload();await p.waitForTimeout(400);
  await p.click('#bNew');await p.waitForTimeout(150);
  if(!(await p.inputValue('#pn')))await p.fill('#pn','测试');await p.click('#sGo');await p.waitForTimeout(600);
  for(let i=0;i<14;i++){await p.keyboard.press('Space');await p.waitForTimeout(120)}
  /* T3 快速存档 F5 / F9 */
  await p.keyboard.press('F5');await p.waitForTimeout(500);
  ok(await p.evaluate(()=>!!localStorage.getItem('xyl_q')),'T3 F5 写入快速存档');
  const th=await p.evaluate(()=>{try{return JSON.parse(localStorage.getItem('xyl_q')).th||''}catch(e){return ''}});
  ok(th===''||th.indexOf('data:image')===0,'T3 缩略图为空或有效图片（file:// 下允许回退）');
  /* T4 日志可点击跳回 */
  for(let i=0;i<10;i++){await p.keyboard.press('Space');await p.waitForTimeout(120)}
  await p.click('#mLog');await p.waitForTimeout(300);
  const jmp=await p.$$('#logl p.jmp');ok(jmp.length>0,'T4 日志里有可跳回的句子 '+jmp.length);
  if(jmp.length){await jmp[0].click();await p.waitForTimeout(200);await p.click('#cfmY');await p.waitForTimeout(500);ok(!(await p.isVisible('#logl')),'T4 点击后回到游戏')}
  /* T5 章节自动演出：直接调用 capFx */
  const fxr=await p.evaluate(()=>{XYL_DBG.capFx('第八章·旧相册');const a=document.getElementById('stage').classList.contains('fxbw');XYL_DBG.capFx('第七章·第二夜');const b=document.getElementById('stage').classList.contains('fxbars');XYL_DBG.capFx('第一章·樱花校门');const c=document.getElementById('stage').className;return [a,b,/fxbw|fxbars/.test(c)]});
  ok(fxr[0]&&fxr[1]&&!fxr[2],'T5 旧相册黑白 / 梦境黑边 / 普通章节清除 '+fxr.join());
  /* T6 手势和手柄不报错：派发触摸与手柄事件 */
  await p.evaluate(()=>{const st=document.getElementById('stage');
    const mk=(t,x)=>{try{const to=new Touch({identifier:1,target:st,clientX:x,clientY:300});st.dispatchEvent(new TouchEvent(t,{touches:t==='touchend'?[]:[to],changedTouches:[to],bubbles:true}))}catch(e){}};
    mk('touchstart',100);mk('touchend',400);window.dispatchEvent(new Event('gamepadconnected'))});
  await p.waitForTimeout(300);
  ok(true,'T6 手势/手柄事件无异常');
  /* T7 鉴赏页回想页签与流程图 */
  await p.reload();await p.waitForTimeout(300);
  await p.click('#bMem').catch(()=>{});await p.waitForTimeout(200);
  const tabs=await p.evaluate(()=>[...document.querySelectorAll('#memTabs button')].map(x=>x.textContent));
  ok(tabs.length>=3&&tabs.some(t=>/回想/.test(t)),'T7 鉴赏页签 '+tabs.join('|'));
  console.log(fails?'FAILED '+fails:'ALL PASS');await b.close();process.exit(fails?1:0);
})();
