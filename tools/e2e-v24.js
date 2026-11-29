// 用法：node tools/e2e-v24.js —— v24 新功能（12 存档位 / 备注锁定 / 自动存档滚动 / 章节回顾 / 走势图 / 分级提示 / 预设 / 名字预填）
const {chromium}=require('playwright');
const URL='file://'+require('path').join(__dirname,'..','index.html');
let fails=0;const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)fails++};
async function boot(b,ls,vp){
  const ctx=await b.newContext({viewport:vp||{width:1280,height:720}});
  const p=await ctx.newPage();p.on('pageerror',e=>{console.log('PAGEERR',e.message);fails++});
  await p.addInitScript(o=>{if(!sessionStorage.__init){sessionStorage.__init=1;for(const k in o)localStorage.setItem(k,o[k])}},ls||{});
  await p.goto(URL);await p.waitForTimeout(400);return p;
}
async function newGame(p){await p.evaluate(()=>localStorage.setItem('xyl_cn','1'));await p.click('#bNew');if(!(await p.inputValue('#pn')))await p.fill('#pn','测试');await p.click('#sGo');await p.waitForTimeout(200)}
async function play(p,until,max=4000){   // 推进剧情：遇选项选第一个
  for(let i=0;i<max;i++){
    if(await p.evaluate(until))return true;
    if(await p.$('#mg.on')){await p.click('#mgsk',{timeout:400}).catch(()=>p.click('#mgbtn',{timeout:400}).catch(()=>{}));await p.waitForTimeout(80);continue}
    if(await p.$('#ph.on')){await p.click('#ph');await p.waitForTimeout(40);continue}
    if(await p.$('#big.on,#cap.on')){await p.mouse.click(640,250);await p.waitForTimeout(60);continue}
    if(await p.$('#chs.on')){const bs=await p.$$('#chs .ch:not(.rw)');await bs[0].click();await p.waitForTimeout(60);continue}
    await p.mouse.click(640,250);await p.waitForTimeout(15);
  }return false;
}
(async()=>{
  const b=await chromium.launch();
  let p=await boot(b,{xyl_set:JSON.stringify({spd:100})});
  /* T1 自动存档滚动 + 章节回顾 */
  await newGame(p);
  const reached=await play(p,()=>!!localStorage.getItem('xyl_auto3'));
  ok(reached,'T1 推进后 xyl_auto3 出现（滚动自动存档 3 份）');
  const ts=await p.evaluate(()=>['xyl_auto','xyl_auto2','xyl_auto3'].map(k=>{try{return JSON.parse(localStorage.getItem(k)).time}catch(e){return -1}}));
  ok(ts[0]>=ts[1]&&ts[1]>=ts[2]&&ts[2]>0,'T1 三份自动存档按新→旧排列 '+ts.join('/'));
  const cp=await p.evaluate(()=>Object.keys(JSON.parse(localStorage.getItem('xyl_cp')||'{}')));
  ok(cp.length>=1,'T1 章节回顾已记录 '+cp.length+' 个: '+cp.join(','));
  const ah=await p.evaluate(()=>__dbg.V().ah||[]);
  ok(ah.length>=1&&new Set(ah.map(x=>x[0])).size===ah.length,'T1 好感走势按章节记录且无重复 '+JSON.stringify(ah));
  /* T2 12 个存档位、备注、锁定 */
  await p.click('#mSave');await p.waitForTimeout(150);
  ok((await p.$$('#slots .slot')).length===6,'T2 第 1 页 6 个存档位');
  await p.click('#slpg button:nth-child(2)');await p.waitForTimeout(100);
  ok((await p.$$eval('#slots .slot b',a=>a.map(x=>x.textContent))).join()==='存档 7,存档 8,存档 9,存档 10,存档 11,存档 12','T2 第 2 页为存档 7–12');
  await p.click('#slots .slw:first-child .slot');await p.waitForTimeout(150);
  ok(!!(await p.evaluate(()=>localStorage.getItem('xyl_s7'))),'T2 存入存档 7');
  p.once('dialog',d=>d.accept('第一章前'));
  await p.click('#slots .slw:first-child .slt .mb:first-child');await p.waitForTimeout(120);
  ok((await p.$eval('#slots .slw:first-child .slot b',e=>e.textContent)).includes('第一章前'),'T2 备注显示');
  await p.click('#slots .slw:first-child .slt .mb:nth-child(2)');await p.waitForTimeout(120);
  ok(await p.$eval('#slots .slw:first-child .slot',e=>e.classList.contains('locked')),'T2 锁定后样式');
  const before=await p.evaluate(()=>localStorage.getItem('xyl_s7'));
  await p.click('#slots .slw:first-child .slot');await p.waitForTimeout(150);
  ok(!(await p.$eval('#cfm',e=>e.classList.contains('on')))&&before===await p.evaluate(()=>localStorage.getItem('xyl_s7')),'T2 锁定的存档位不能覆盖');
  /* T3 读档页签：自动存档 / 章节回顾（需有结局）*/
  await p.click('[data-close=sl]');await p.waitForTimeout(100);
  await p.evaluate(()=>__dbg.end('e1'));await p.waitForTimeout(200);
  ok((await p.$eval('#eChart',e=>e.innerHTML)).includes('<svg')||(await p.evaluate(()=>(__dbg.V().ah||[]).length))<1,'T3 结局页生成走势图');
  console.log('   eChart:',(await p.$eval('#eChart',e=>e.textContent)).slice(0,40));
  await p.click('#eB');await p.waitForTimeout(500);
  const cfm=await p.$eval('#cfm',e=>e.classList.contains('on'));if(cfm){await p.click('#cfmN')}
  await p.click('#bLoad');await p.waitForTimeout(150);
  const tabs=await p.$$eval('#slpg button',a=>a.map(x=>x.textContent));
  ok(tabs.join()==='存档 1–6,存档 7–12,快速 / 自动,章节回顾','T3 读档页签 '+tabs.join('|'));
  await p.click('#slpg button:nth-child(3)');ok((await p.$$('#slots .slot:not(.empty)')).length>=2,'T3 自动存档页有存档');
  await p.click('#slpg button:nth-child(4)');ok((await p.$$('#slots .slot')).length>=1,'T3 章节回顾页有记录');
  await p.click('[data-close=sl]');
  /* T4 结局一览：分级提示 + 版本图 */
  await p.click('#bEnd');await p.waitForTimeout(150);
  ok((await p.$$('#galv .vchip')).length===8,'T4 版本图 8 格');
  const lockedHint=async()=>p.$$eval('#galg .gc:not(.ok) p',a=>a[0].textContent);
  await p.click('#galTip [data-v="0"]');ok((await lockedHint()).includes('提示已隐藏'),'T4 隐藏档');
  await p.click('#galTip [data-v="1"]');const h1=await lockedHint();
  await p.click('#galTip [data-v="2"]');const h2=await lockedHint();
  ok(h1!==h2&&!/\d/.test(h1)&&!h1.includes('好感'),'T4 模糊档只给方向、不含数值条件，且与完整档不同 ['+h1+'] vs ['+h2+']');
  ok((await p.evaluate(()=>__dbg.settings().tip))===2,'T4 选择被保存');
  await p.click('[data-close=gal]');
  /* T5 预设 + 名字预填 */
  await p.click('#bSet');await p.click('.tab[data-t=pP]');await p.click('#presets [data-p=read]');
  const st=await p.evaluate(()=>__dbg.settings());
  ok(st.font==='l'&&st.motion===0&&st.spd===35&&st.tip===2,'T5 阅读舒适预设生效且保留提示档位');
  await p.click('#presets [data-p=def]');ok((await p.evaluate(()=>__dbg.settings())).font==='m','T5 默认预设还原');
  await p.click('[data-close=set]');
  await p.evaluate(()=>localStorage.setItem('xyl_cn','1'));await p.click('#bNew');await p.waitForTimeout(100);
  ok((await p.inputValue('#pn'))==='测试','T5 二周目预填上次的名字');
  await p.close();
  /* T7 鉴赏 */
  const pg=await boot(b,{xyl_cg:JSON.stringify({cg_gate:1}),xyl_bgm:JSON.stringify({Upbeat1:1,Cozy1:1}),xyl_end:JSON.stringify({e3:1})});
  await pg.click('#bMem');await pg.waitForTimeout(150);
  ok((await pg.$$('#memg .cgc:not(.lock)')).length===1&&(await pg.$$('#memg .cgc.lock')).length===3,'T7 CG：1 张解锁 3 张锁定');
  await pg.click('#memg .cgc:not(.lock)');ok(await pg.$eval('#cgv',e=>e.classList.contains('on')),'T7 点击打开大图');
  await pg.click('#cgv');ok(!(await pg.$eval('#cgv',e=>e.classList.contains('on'))),'T7 点击关闭大图');
  await pg.click('#memTabs button[data-t="2"]');await pg.waitForTimeout(100);
  const unl=await pg.$$eval('#memg .bgr:not(.lock)',a=>a.length);
  ok(unl===3,'T7 音乐：Upbeat1 + Cozy1 + 结局 e3 的 Melancholy2 = 3 首解锁，实际 '+unl);
  await pg.click('#memg .bgr:not(.lock) .mb');await pg.waitForTimeout(150);
  ok((await pg.$eval('#memg .bgr:not(.lock) .mb',e=>e.textContent)).includes('停止'),'T7 试听后按钮变“停止”');
  await pg.screenshot({path:'/tmp/mem_music.png'});
  await pg.click('[data-close=mem]');await pg.waitForTimeout(100);
  ok(!(await pg.$eval('#mem',e=>e.classList.contains('on'))),'T7 关闭鉴赏页');
  await pg.click('#bMem');await pg.click('#memTabs button[data-t="1"]');await pg.screenshot({path:'/tmp/mem_cg.png'});await pg.screenshot({path:'/tmp/title_desk.png'});
  await pg.close();
  /* T8 键盘与读屏 */
  const pk=await boot(b,{xyl_set:JSON.stringify({spd:100}),xyl_end:JSON.stringify({e3:1})});
  await pk.focus('#bSet');await pk.keyboard.press('Enter');await pk.waitForTimeout(150);
  ok(await pk.$eval('#set',e=>e.getAttribute('role')==='dialog'&&e.getAttribute('aria-modal')==='true'),'T8 设置面板是 dialog');
  ok(await pk.evaluate(()=>!!document.activeElement.closest('#set')),'T8 打开面板后焦点进入面板');
  ok(await pk.$eval('#set .seg button',e=>e.hasAttribute('aria-pressed')),'T8 开关按钮带 aria-pressed');
  await pk.keyboard.press('Escape');await pk.waitForTimeout(150);
  ok((await pk.evaluate(()=>document.activeElement.id))==='bSet','T8 Esc 关闭后焦点回到“设置”按钮');
  await newGame(pk);
  ok(await pk.evaluate(()=>document.getElementById('tx').getAttribute('aria-hidden')==='true'),'T8 逐字文本区对读屏隐藏');
  await play(pk,()=>!!document.querySelector('#chs.on'),1500);
  const srt=await pk.$eval('#sr',e=>e.textContent);ok(srt.length>2,'T8 读屏播报区有整句文本：'+srt.slice(0,24));
  const opts=await pk.$$eval('#chs .ch:not(.rw)',a=>a.map(x=>x.textContent));
  ok(opts.length>=2,'T8 出现 '+opts.length+' 个选项');
  ok(await pk.$eval('#chs',e=>e.getAttribute('role')==='group'),'T8 选项容器有 group 语义');
  await pk.keyboard.press('ArrowDown');
  ok((await pk.evaluate(()=>[...document.querySelectorAll('#chs .ch')].indexOf(document.activeElement)))===1,'T8 ↓ 把焦点移到第 2 项');
  ok((await pk.evaluate(()=>getComputedStyle(document.querySelector('#chs .ch'),'::before').content)).includes('1'),'T8 键盘模式下选项前显示序号');
  await pk.keyboard.press('2');await pk.waitForTimeout(200);
  ok((await pk.evaluate(()=>__dbg.hist()))[0].p===opts[1],'T8 按数字键 2 选中第 2 项：'+opts[1].slice(0,16));
  await pk.close();
  /* T6 手机竖屏/横屏截图与加载条 */
  const pm=await boot(b,{xyl_set:JSON.stringify({spd:100,ui:'mob'})},{width:390,height:844});
  await pm.waitForTimeout(1500);
  ok(await pm.$eval('#ldbar',e=>e.classList.contains('done')),'T6 预载完成后加载条淡出');
  await pm.screenshot({path:'/tmp/mob_portrait_title.png'});
  console.log(fails?'FAILED '+fails:'ALL PASS');await b.close();process.exit(fails?1:0);
})();
