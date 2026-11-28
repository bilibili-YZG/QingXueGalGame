const {spawn}=require('child_process');
const http=require('http'),fs=require('fs');
const CHROME='C:/Program Files/Google/Chrome/Application/chrome.exe';
const PORT=9340;
const URL='file:///C:/Users/%E5%BC%A0%E5%AE%81%E6%98%8A/Documents/GitHub/QingXueGalGame/index.html';
const ch=spawn(CHROME,['--headless=new','--disable-gpu','--mute-audio','--no-first-run','--no-default-browser-check',
  '--remote-debugging-port='+PORT,'--user-data-dir=C:/Users/张宁昊/AppData/Local/Temp/cdp9','--window-size=1280,720',URL],{stdio:'ignore'});
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
function get(p){return new Promise((res,rej)=>{http.get({host:'127.0.0.1',port:PORT,path:p},r=>{let d='';r.on('data',c=>d+=c);r.on('end',()=>res(JSON.parse(d)))}).on('error',rej)})}
(async()=>{
  let list;for(let i=0;i<80;i++){try{list=await get('/json/list');if(list&&list.some(t=>t.type==='page'&&t.webSocketDebuggerUrl))break}catch(e){}await sleep(250)}
  const page=list.find(t=>t.type==='page');
  const ws=new WebSocket(page.webSocketDebuggerUrl);let id=0;const pend=new Map();
  ws.onmessage=e=>{const m=JSON.parse(e.data);if(m.id&&pend.has(m.id)){pend.get(m.id)(m);pend.delete(m.id)}};
  await new Promise(r=>ws.onopen=r);
  const send=(m,p={})=>new Promise(r=>{const i=++id;pend.set(i,r);ws.send(JSON.stringify({id:i,method:m,params:p}))});
  const ev=async(x)=>{const r=await send('Runtime.evaluate',{expression:x,returnByValue:true,awaitPromise:true});if(r.result&&r.result.exceptionDetails)return 'ERR:'+(r.result.exceptionDetails.exception&&r.result.exceptionDetails.exception.description);return r.result.result.value};
  await send('Runtime.enable');await sleep(1800);

  // 纯静态：进入游戏（走开始流程）后强制显示结局页，不依赖剧本
  await ev("document.getElementById('bNew').click()");await sleep(200);
  await ev("document.getElementById('sGo').click()");await sleep(600);
  await ev("document.getElementById('endc').classList.add('on');document.getElementById('eN').textContent='测试结局';document.getElementById('eT').textContent='ENDING · 测试'");
  await sleep(1500);
  console.log('POS:',await ev("JSON.stringify({pos:getComputedStyle(document.getElementById('endc')).position,inset:getComputedStyle(document.getElementById('endc')).inset,fileHasInset:document.documentElement.outerHTML.indexOf('#endc{position:absolute')>=0})"));
  console.log('A:',await ev(`(()=>{const b=document.getElementById('eB'),r=b.getBoundingClientRect();
    return JSON.stringify({rect:[r.x|0,r.y|0,r.width|0,r.height|0],
      at:[...document.elementsFromPoint(r.x+r.width/2,r.y+r.height/2)].map(x=>x.tagName+'#'+x.id),
      endcPE:getComputedStyle(document.getElementById('endc')).pointerEvents,
      bodyPE:getComputedStyle(document.body).pointerEvents})})()`));
  const r=JSON.parse(await ev("JSON.stringify(document.getElementById('eB').getBoundingClientRect())"));
  const cx=Math.round(r.x+r.width/2),cy=Math.round(r.y+r.height/2);
  await ev("window.__n=0;document.addEventListener('click',function(){window.__n++},true);document.getElementById('eB').addEventListener('click',function(){window.__fired=1})");
  await send('Input.dispatchMouseEvent',{type:'mousePressed',x:cx,y:cy,button:'left',buttons:1,clickCount:1});
  await send('Input.dispatchMouseEvent',{type:'mouseReleased',x:cx,y:cy,button:'left',buttons:0,clickCount:1});
  await sleep(300);
  console.log('B: doc clicks=',await ev("window.__n"),' eB fired=',await ev("window.__fired"),
    ' title=',await ev("document.getElementById('title').classList.contains('on')"));
  ws.close();ch.kill();process.exit(0);
})().catch(e=>{console.error('FAIL',e);ch.kill();process.exit(1)});