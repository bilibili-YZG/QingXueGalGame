// 用法：node tools/e2e-v27.js —— v27：日志标题常驻 / 结局页可滚动 / 好感分档与低好感语气
const {chromium}=require('playwright');
const URL='file://'+require('path').join(__dirname,'..','index.html');
let fails=0;const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)fails++};
(async()=>{
  const b=await chromium.launch();
  for(const [name,vp] of [['桌面',{width:1280,height:720}],['手机竖屏',{width:390,height:844}]]){
    const ctx=await b.newContext({viewport:vp});const p=await ctx.newPage();p.on('pageerror',e=>{console.log('PAGEERR',e.message);fails++});
    await p.goto(URL);await p.waitForTimeout(500);
    await p.evaluate(()=>localStorage.setItem('xyl_cn','1'));await p.reload();await p.waitForTimeout(400);
    await p.click('#bNew');await p.waitForTimeout(150);
    if(!(await p.inputValue('#pn')))await p.fill('#pn','测试');await p.click('#sGo');await p.waitForTimeout(600);
    for(let i=0;i<40;i++){await p.keyboard.press('Space');await p.waitForTimeout(60)}
    await p.click('#mLog').catch(async()=>{await p.keyboard.press('l')});await p.waitForTimeout(300);
    const r=await p.evaluate(()=>{const pn=document.querySelector('#log .panel'),h=document.querySelector('#log .lhead'),x=document.querySelector('#log .x');
      if(!pn||!h)return {err:'no lhead'};
      pn.scrollTop=Math.floor(pn.scrollHeight/2);
      const pr=pn.getBoundingClientRect(),hr=h.getBoundingClientRect(),xr=x.getBoundingClientRect();
      return {sh:pn.scrollHeight,ch:pn.clientHeight,st:pn.scrollTop,dTop:Math.round(hr.top-pr.top),xIn:xr.top>=pr.top-1&&xr.bottom<=pr.top+hr.height+1,pos:getComputedStyle(h).position}});
    console.log(name,JSON.stringify(r));
    ok(r.sh>r.ch&&r.st>0,name+' 日志已滚动到中间');
    ok(Math.abs(r.dTop)<=1&&r.xIn,name+' 滚动后标题栏与关闭按钮仍在面板顶部');
    await p.screenshot({path:'/tmp/log_'+(vp.width)+'.png'});
    await ctx.close();
  }

  /* CG 与立绘不重叠（豆浆铺台风夜 cg_storm 等） */
  {
    const ctx=await b.newContext({viewport:{width:1280,height:720}});const p=await ctx.newPage();p.on('pageerror',e=>{console.log('PAGEERR',e.message);fails++});
    await p.goto(URL);await p.waitForTimeout(500);
    await p.evaluate(()=>localStorage.setItem('xyl_cn','1'));await p.reload();await p.waitForTimeout(400);
    await p.click('#bNew');await p.waitForTimeout(150);
    if(!(await p.inputValue('#pn')))await p.fill('#pn','测试');await p.click('#sGo');await p.waitForTimeout(600);
    for(let i=0;i<30;i++){await p.keyboard.press('Space');await p.waitForTimeout(50)}
    for(const bg of ['cg_storm','cg_sunrise','cg_umbrella','cg_gate','tsall']){
      const r=await p.evaluate(async(bg)=>{const D=XYL_DBG,c=D.cur();
        D.setBg('01_classroom_day',true);c.cy.on=true;c.cy.o='rst';c.cy.e='sur';c.np={on:true,id:'gp',e:'nrm',side:'l'};D.showCy();D.showNp();
        await new Promise(r=>setTimeout(r,500));
        const before={spr:document.getElementById('spr').classList.contains('on'),np:document.getElementById('npc').classList.contains('on')};
        D.setBg(bg,true);D.showCy();D.showNp();await new Promise(r=>setTimeout(r,500));
        const on={spr:document.getElementById('spr').classList.contains('on'),np:document.getElementById('npc').classList.contains('on'),cyon:document.getElementById('stage').classList.contains('cyon'),dual:document.getElementById('stage').classList.contains('dual'),cg:D.onCg()};
        D.setBg('01_classroom_day',true);D.showCy();D.showNp();await new Promise(r=>setTimeout(r,500));
        const after={spr:document.getElementById('spr').classList.contains('on')};
        return {before,on,after}},bg);
      ok(r.before.spr,bg+' 普通背景下立绘正常显示');
      ok(r.on.cg&&!r.on.spr&&!r.on.np&&!r.on.cyon&&!r.on.dual,bg+' 播 CG 时立绘、同学立绘都不显示 '+JSON.stringify(r.on));
      ok(r.after.spr,bg+' 回到普通背景后立绘恢复');
    }
    await p.evaluate(()=>{const D=XYL_DBG,c=D.cur();c.cy.on=true;c.cy.o='rst';c.cy.e='sur';D.setBg('cg_storm',true);D.showCy()});await p.waitForTimeout(600);
    await p.screenshot({path:'/tmp/cg_storm.png'});
    await ctx.close();
  }
  await b.close();console.log(fails?'FAILED '+fails:'ALL PASS');process.exit(fails?1:0)})();
