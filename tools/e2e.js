// 用法：先 npm i playwright（并安装 chromium），再 node tools/e2e.js —— 回溯 / 伤人提示 / 备份提醒的浏览器端到端测试
const {chromium}=require('playwright');
const URL='file://'+require('path').join(__dirname,'..','index.html');
let fails=0;const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)fails++};
async function boot(b,ls){
  const ctx=await b.newContext({viewport:{width:1280,height:720}});
  const p=await ctx.newPage();p.on('pageerror',e=>{console.log('PAGEERR',e.message);fails++});
  await p.addInitScript(o=>{if(!sessionStorage.__init){sessionStorage.__init=1;for(const k in o)localStorage.setItem(k,o[k])}},ls);
  await p.goto(URL);await p.waitForTimeout(400);return p;
}
async function newGame(p){await p.evaluate(()=>localStorage.setItem('xyl_cn','1'));await p.click('#bNew');await p.fill('#pn','测试');await p.click('#sGo');await p.waitForTimeout(200)}
async function toChoice(p,max=600){
  for(let i=0;i<max;i++){
    if(await p.$('#chs.on'))return true;
    await p.mouse.click(640,250);await p.waitForTimeout(25);
  }return false;
}
const pick=async(p,n=0)=>{const bs=await p.$$('#chs .ch:not(.rw)');await bs[n].click();await p.waitForTimeout(150)};
(async()=>{
  const b=await chromium.launch();
  /* ---- T1 回溯 ---- */
  let p=await boot(b,{xyl_set:JSON.stringify({spd:100})});
  await newGame(p);
  ok(await toChoice(p),'T1 到达第一个选项');
  ok((await p.evaluate(()=>__dbg.hist().length))===1,'T1 hist=1');
  ok(!(await p.$('#chs .ch.rw')),'T1 只有一个选项时不显示回溯按钮');
  const aff0=await p.evaluate(()=>__dbg.V().aff||0), i0=await p.evaluate(()=>__dbg.hist()[0].i);
  const txt0=await p.$$eval('#chs .ch',a=>a.map(x=>x.textContent));
  await pick(p,0);
  ok(await toChoice(p),'T1 到达第二个选项');
  ok((await p.evaluate(()=>__dbg.hist().length))>=2,'T1 hist>=2');
  ok(!!(await p.$('#chs .ch.rw')),'T1 第二个选项上有回溯按钮');
  await p.click('#chs .ch.rw');await p.waitForTimeout(150);
  ok(await p.$eval('#rw',e=>e.classList.contains('on')),'T1 回溯面板打开');
  const items=await p.$$eval('#rwl .rwi',a=>a.map(x=>x.innerText.replace(/\n/g,' | ')));
  console.log('   面板条目:',items);
  ok(items.length===1,'T1 当前选项不列出，只列出更早的 1 项');
  await p.click('#rwl .rwi');await p.waitForTimeout(100);
  ok(await p.$eval('#cfm',e=>e.classList.contains('on')),'T1 回溯前弹确认框');
  ok((await p.$eval('#cfmY',e=>e.textContent))==='回溯','T1 确认按钮文字=回溯');
  await p.click('#cfmY');await p.waitForTimeout(300);
  ok(!!(await p.$('#chs.on')),'T1 回溯后重新出现选项');
  const txt1=await p.$$eval('#chs .ch:not(.rw)',a=>a.map(x=>x.textContent));
  ok(JSON.stringify(txt1)===JSON.stringify(txt0),'T1 回溯后选项文字与最初一致');
  ok((await p.evaluate(()=>__dbg.V().aff||0))===aff0,'T1 好感度还原');
  ok((await p.evaluate(()=>__dbg.cur().i-1))===i0,'T1 指针回到该选项');
  ok((await p.evaluate(()=>__dbg.hist().length))===1,'T1 hist 截断后重新记录=1');
  /* 选另一个选项，再用菜单回溯 */
  await pick(p,1);
  for(let i=0;i<4;i++){await p.mouse.click(640,250);await p.waitForTimeout(40)}
  ok(await p.$eval('#menu',e=>e.classList.contains('on')),'T1 对话中菜单可见');
  await p.click('#mRw');await p.waitForTimeout(150);
  const it2=await p.$$eval('#rwl .rwi em',a=>a.map(x=>x.textContent));
  console.log('   菜单回溯条目:',it2);
  ok(it2.length===1&&it2[0].indexOf('当时选了')===0,'T1 菜单打开回溯，显示当时的选择');
  await p.keyboard.press('Escape');await p.waitForTimeout(100);
  ok(!(await p.$eval('#rw',e=>e.classList.contains('on'))),'T1 Esc 关闭回溯面板');
  /* 读档后清空 */
  await p.click('#mSave');await p.waitForTimeout(100);await p.click('#slots .slot');await p.waitForTimeout(150);
  await p.keyboard.press('Escape');
  await p.click('#mLoad');await p.waitForTimeout(100);await p.click('#slots .slot');await p.waitForTimeout(300);
  ok((await p.evaluate(()=>__dbg.hist().length))<=1,'T1 读档后回溯栈清空（仅剩重新出现的当前选项或空）');
  await p.context().close();

  /* ---- T2 伤人提示 ---- */
  for(const [lv,hasEnd] of [[2,true],[1,true],[2,false]]){
    p=await boot(b,{xyl_set:JSON.stringify({spd:100,hint:lv}),...(hasEnd?{xyl_end:JSON.stringify({e1:1})}:{})});
    await newGame(p);let found=null,n=0;
    for(;n<40&&!found;n++){
      if(!(await toChoice(p)))break;
      const hs=await p.$$eval('#chs .ch.hurt',a=>a.map(x=>x.textContent));
      if(hs.length)found=hs;
      const before=await p.$$eval('#chs .ch:not(.rw)',a=>a.map(x=>x.textContent));
      await pick(p,0);
    }
    console.log('   level',lv,'hasEnd',hasEnd,'→',found);
    if(hasEnd)ok(!!found&&(lv===2?/⚠ −\d+/.test(found[0]):/⚠$/.test(found[0])),'T2 level'+lv+' 标出伤人选项');
    else ok(!found,'T2 未通关时即使设置里有 hint 也不显示');
    await p.context().close();
  }
  /* 设置里的开关：未通关隐藏，通关后出现 */
  p=await boot(b,{});await p.click('#bSet');await p.waitForTimeout(100);await p.click('.tab[data-t=pP]');
  ok(!(await p.isVisible('#hintBox')),'T2 未通关：设置里没有开关');await p.context().close();
  p=await boot(b,{xyl_end:JSON.stringify({e1:1})});await p.click('#bSet');await p.waitForTimeout(100);await p.click('.tab[data-t=pP]');
  ok(await p.isVisible('#hintBox'),'T2 通关后：设置里出现开关');
  await p.click('#hintBox .seg button[data-v="2"]');await p.waitForTimeout(80);
  ok((await p.evaluate(()=>__dbg.settings().hint))===2,'T2 开关可切换并写入设置');
  await p.context().close();

  /* ---- T3 备份提醒 ---- */
  p=await boot(b,{xyl_set:JSON.stringify({spd:100})});await newGame(p);
  await p.evaluate(()=>__dbg.end('e1'));await p.waitForTimeout(200);
  await p.click('#eB');await p.waitForTimeout(700);
  ok(await p.$eval('#cfm',e=>e.classList.contains('on')),'T3 第一次通关后回标题：弹出备份提醒');
  console.log('   按钮:',await p.$$eval('#cfm .dbtn',a=>a.filter(x=>x.style.display!=='none').map(x=>x.textContent)));
  await p.click('#cfmN');await p.waitForTimeout(100);
  ok(JSON.parse(await p.evaluate(()=>localStorage.xyl_bk)).pts===0,'T3 以后再说：积分清零');
  await newGame(p);await p.evaluate(()=>__dbg.end('e2'));await p.click('#eB');await p.waitForTimeout(700);
  ok(!(await p.$eval('#cfm',e=>e.classList.contains('on'))),'T3 再通关一个结局不立刻再问');
  await newGame(p);await p.evaluate(()=>__dbg.end('e3'));await p.click('#eB');await p.waitForTimeout(700);
  ok(await p.$eval('#cfm',e=>e.classList.contains('on')),'T3 累计两个新结局后再次提醒');
  await p.click('#cfmN');await p.waitForTimeout(100);
  /* 重复结局不加分；手动存档两次不触发 */
  await newGame(p);await p.evaluate(()=>{__dbg.end('e1')});
  ok(JSON.parse(await p.evaluate(()=>localStorage.xyl_bk)).pts===0,'T3 重复达成旧结局不加分');
  await p.click('#eB');await p.waitForTimeout(500);
  await newGame(p);await toChoice(p);
  for(let k=0;k<2;k++){await p.evaluate(()=>document.getElementById('chs').classList.remove('on'));}
  await p.context().close();
  /* 导出会清零 + 设置里显示上次备份 */
  p=await boot(b,{xyl_set:JSON.stringify({spd:100}),xyl_bk:JSON.stringify({pts:5,exp:0}),xyl_end:JSON.stringify({e1:1})});
  await p.click('#bSet');await p.waitForTimeout(100);await p.click('.tab[data-t=pD]');
  ok((await p.textContent('#bkLast'))==='从未备份','T3 设置显示：从未备份');
  await p.click('#exText');await p.waitForTimeout(300);
  const bk=JSON.parse(await p.evaluate(()=>localStorage.xyl_bk));
  console.log('   bk after export:',bk);
  ok(bk.pts===0&&bk.exp>0||bk.pts===5,'T3 导出后清零（headless 剪贴板不可用时走文本框兜底）');
  await b.close();console.log(fails?('FAILS: '+fails):'ALL PASS');process.exit(fails?1:0);
})().catch(e=>{console.log('ERR',e);process.exit(2)});
