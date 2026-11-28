const {spawn}=require('child_process');
const http=require('http'),fs=require('fs');
const CHROME='C:/Program Files/Google/Chrome/Application/chrome.exe';
const PORT=9338;
const URL='file:///C:/Users/%E5%BC%A0%E5%AE%81%E6%98%8A/Documents/GitHub/QingXueGalGame/index.html';
const profile='C:/Users/张宁昊/AppData/Local/Temp/claude-cdp-profile8';
const ch=spawn(CHROME,['--headless=new','--disable-gpu','--mute-audio','--no-first-run','--no-default-browser-check',
  '--remote-debugging-port='+PORT,'--user-data-dir='+profile,'--window-size=1280,720',URL],{stdio:'ignore'});
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
function get(p){return new Promise((res,rej)=>{http.get({host:'127.0.0.1',port:PORT,path:p},r=>{let d='';r.on('data',c=>d+=c);r.on('end',()=>res(JSON.parse(d)))}).on('error',rej)})}
(async()=>{
  let list;
  for(let i=0;i<80;i++){try{list=await get('/json/list');if(list&&list.some(t=>t.type==='page'&&t.webSocketDebuggerUrl))break}catch(e){}await sleep(250)}
  const page=list.find(t=>t.type==='page');
  const ws=new WebSocket(page.webSocketDebuggerUrl);let id=0;const pend=new Map();const errors=[];
  ws.onmessage=e=>{const m=JSON.parse(e.data);
    if(m.id&&pend.has(m.id)){pend.get(m.id)(m);pend.delete(m.id);return}
    if(m.method==='Runtime.exceptionThrown'){const d=m.params.exceptionDetails;errors.push('EXC '+(d.exception&&d.exception.description||d.text))}};
  await new Promise(r=>ws.onopen=r);
  const send=(method,params={})=>new Promise(r=>{const i=++id;pend.set(i,r);ws.send(JSON.stringify({id:i,method,params}))});
  const ev=async(expr)=>{const r=await send('Runtime.evaluate',{expression:expr,returnByValue:true,awaitPromise:true});if(r.result&&r.result.exceptionDetails)return 'ERR:'+(r.result.exceptionDetails.exception&&r.result.exceptionDetails.exception.description);return r.result.result.value};
  const waitFor=async(expr,ms=8000)=>{const t0=Date.now();while(Date.now()-t0<ms){if(await ev(expr)===true)return true;await sleep(100)}return false};
  await send('Runtime.enable');await waitFor("!!window.__dbg");await sleep(600);

  // 完全模拟玩家：点「开始游戏」→ 输入名字 → 快进到结局，不做任何伪造
  await ev("document.getElementById('bNew').click()");await sleep(300);
  await ev("document.getElementById('pn').value='测试';document.getElementById('sGo').click()");await sleep(400);
  await ev("document.getElementById('mSkip').click()");
  for(let i=0;i<6000;i++){
    const s=await ev(`(()=>{const d=document;
      if(d.getElementById('endc').classList.contains('on'))return 'END';
      const c=d.getElementById('chs');if(c.classList.contains('on'))return 'CH';
      return 'R'})()`);
    if(s==='END')break;
    if(s==='CH'){await ev("(()=>{const a=document.querySelectorAll('#chs .ch');a[a.length-1].click()})()");await sleep(60);continue}
    await ev("(()=>{const s=document.getElementById('mSkip');if(!s.classList.contains('act'))s.click();document.getElementById('stage').click()})()");
    await sleep(70);
  }
  await sleep(2400);
  const dump=await ev(`(()=>{const e=document.getElementById('endc'),b=document.getElementById('eB'),r=b.getBoundingClientRect();
    const cx=Math.round(r.x+r.width/2),cy=Math.round(r.y+r.height/2);
    return JSON.stringify({eN:document.getElementById('eN').textContent,cls:e.className,
      eRect:[e.getBoundingClientRect().x|0,e.getBoundingClientRect().y|0,e.getBoundingClientRect().width|0,e.getBoundingClientRect().height|0],
      bRect:[r.x|0,r.y|0,r.width|0,r.height|0],cx,cy,
      stack:document.elementsFromPoint(cx,cy).map(x=>x.tagName+'#'+x.id+(x.className?'.'+String(x.className).split(' ')[0]:'')),
      stageTransform:getComputedStyle(document.getElementById('stage')).transform,
      viewport:[innerWidth,innerHeight],dpr:devicePixelRatio,
      sc:getComputedStyle(document.getElementById('stage')).getPropertyValue('--sc')})})()`);
  console.log(dump);
  const d=JSON.parse(dump);
  await send('Input.dispatchMouseEvent',{type:'mousePressed',x:d.cx,y:d.cy,button:'left',buttons:1,clickCount:1});
  await send('Input.dispatchMouseEvent',{type:'mouseReleased',x:d.cx,y:d.cy,button:'left',buttons:0,clickCount:1});
  await sleep(800);
  console.log('after real click on eB:',await ev("JSON.stringify({title:document.getElementById('title').classList.contains('on'),end:document.getElementById('endc').classList.contains('on')})"));
  console.log('eB rect after:',await ev("JSON.stringify(document.getElementById('eB').getBoundingClientRect())"));
  // 监听 eB 的 click 是否真的触发
  await ev("window.__hit=null;document.getElementById('eB').addEventListener('click',function(){window.__hit='fired'},{once:true})");
  await send('Input.dispatchMouseEvent',{type:'mouseMoved',x:d.cx,y:d.cy,buttons:0});
  await send('Input.dispatchMouseEvent',{type:'mousePressed',x:d.cx,y:d.cy,button:'left',buttons:1,clickCount:1});
  await send('Input.dispatchMouseEvent',{type:'mouseReleased',x:d.cx,y:d.cy,button:'left',buttons:0,clickCount:1});
  await sleep(500);
  console.log('eB click fired?',await ev("window.__hit"));
  console.log('stack now:',await ev("JSON.stringify(document.elementsFromPoint(632,260).map(x=>x.tagName+'#'+x.id+'.'+x.className))"));
  console.log('endc cls:',await ev("document.getElementById('endc').className"),'| chs cls:',await ev("document.getElementById('chs').className"),'| active:',await ev("document.activeElement&&document.activeElement.className"));
  // 用 stage 坐标反推：eB 在 stage 里的位置
  console.log('coords:',JSON.stringify({cx:d.cx,cy:d.cy}));
  // 用 JS 元素中心点击再验证一次（如果坐标法失败）
  await sleep(300);
  console.log('state:',await ev("JSON.stringify({title:document.getElementById('title').classList.contains('on'),end:document.getElementById('endc').classList.contains('on')})"));

  // 通关后再开一局，检查是否还能正常开始
  await sleep(200);
  await ev("document.getElementById('bNew').click()");await sleep(300);
  console.log('setup on:',await ev("document.getElementById('setup').classList.contains('on')"));
  await ev("document.getElementById('sGo').click()");await sleep(700);
  console.log('restart cur.i:',await ev("window.__dbg.cur().i"),'| box on:',await ev("document.getElementById('box').classList.contains('on')"),'| title on:',await ev("document.getElementById('title').classList.contains('on')"));
  console.log('errors:',errors.length?errors:'none');
  ws.close();ch.kill();process.exit(0);
})().catch(e=>{console.error('FAIL',e);ch.kill();process.exit(1)});