// 用法：node tools/e2e-gender.js —— 主角性别差异（浏览器端到端）：男 / 女各开一局，推进第一章，核对台词与专属小场景确实不同
const {chromium}=require('playwright');
const URL='file://'+require('path').join(__dirname,'..','index.html');
let fails=0;const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)fails++};
async function play(b,g){
  const ctx=await b.newContext({viewport:{width:1280,height:720}});const p=await ctx.newPage();
  p.on('pageerror',e=>{console.log('PAGEERR',e.message);fails++});
  await p.goto(URL);await p.waitForTimeout(400);
  await p.evaluate(()=>localStorage.setItem('xyl_cn','1'));await p.reload();await p.waitForTimeout(400);
  await p.click('#bNew');await p.waitForTimeout(150);
  await p.fill('#pn','测试');await p.click(g==='f'?'#gf':'#gm');
  const hint=await p.textContent('#cp');
  await p.click('#sGo');await p.waitForTimeout(500);
  for(let i=0;i<260;i++){
    const ch=await p.$('#chs.on .ch:not(.rw)');
    if(ch){await ch.click()}else{await p.keyboard.press('Space')}
    await p.waitForTimeout(35);
    const t=await p.evaluate(()=>document.getElementById('log')?document.getElementById('log').innerText:'');
    if(/小群|半场球/.test(t)&&/下午|晚上/.test(t))break;
  }
  await p.keyboard.press('l');await p.waitForTimeout(300);
  const log=await p.evaluate(()=>document.getElementById('log').innerText);
  await ctx.close();return {log,hint};
}
(async()=>{
  const b=await chromium.launch();
  const m=await play(b,'m'),f=await play(b,'f');
  ok(/男生、女生的剧情有不同/.test(m.hint),'开局页提示“性别有不同剧情”');
  ok(/肩线/.test(m.log)&&!/王子演公主/.test(m.log),'男主角：闻一鸣邀请用“肩线”版');
  ok(/王子演公主/.test(f.log)&&!/肩线/.test(f.log),'女主角：闻一鸣邀请用“王子演公主”版');
  ok(/半场球/.test(m.log)&&!/女生小群|小群/.test(m.log),'男主角：同桌之后，张宁远约球');
  ok(/小群/.test(f.log)&&!/半场球/.test(f.log),'女主角：同桌之后，李佳瑜拉进女生小群');
  await b.close();
  console.log(fails?'FAILED':'ALL PASS');process.exit(fails?1:0);
})();
