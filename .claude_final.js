const {spawn}=require('child_process');
const http=require('http'),fs=require('fs');
const CHROME='C:/Program Files/Google/Chrome/Application/chrome.exe';
const PORT=9341;
const URL='file:///C:/Users/%E5%BC%A0%E5%AE%81%E6%98%8A/Documents/GitHub/QingXueGalGame/index.html';
const ch=spawn(CHROME,['--headless=new','--disable-gpu','--mute-audio','--no-first-run','--no-default-browser-check',
  '--remote-debugging-port='+PORT,'--user-data-dir=C:/Users/张宁昊/AppData/Local/Temp/cdpA','--window-size=1280,720',URL],{stdio:'ignore'});
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
function get(p){return new Promise((res,rej)=>{http.get({host:'127.0.0.1',port:PORT,path:p},r=>{let d='';r.on('data',c=>d+=c);r.on('end',()=>res(JSON.parse(d)))}).on('error',rej)})}
(async()=>{
  let list;for(let i=0;i<80;i++){try{list=await get('/json/list');if(list&&list.some(t=>t.type==='page'&&t.webSocketDebuggerUrl))break}catch(e){}await sleep(250)}
  const page=list.find(t=>t.type==='page');
  const ws=new WebSocket(page.webSocketDebuggerUrl);let id=0;const pend=new Map();const errors=[];
  ws.onmessage=e=>{const m=JSON.parse(e.data);
    if(m.id&&pend.has(m.id)){pend.get(m.id)(m);pend.delete(m.id);return}
    if(m.method==='Runtime.exceptionThrown'){const d=m.params.exceptionDetails;errors.push('EXC '+(d.exception&&d.exception.description||d.text))}};
  await new Promise(r=>ws.onopen=r);
  const send=(m,p={})=>new Promise(r=>{const i=++id;pend.set(i,r);ws.send(JSON.stringify({id:i,method:m,params:p}))});
  const ev=async(x)=>{const r=await send('Runtime.evaluate',{expression:x,returnByValue:true,awaitPromise:true});if(r.result&&r.result.exceptionDetails)return 'ERR:'+(r.result.exceptionDetails.exception&&r.result.exceptionDetails.exception.description);return r.result.result.value};
  const waitFor=async(x,ms=8000)=>{const t=Date.now();while(Date.now()-t<ms){if(await ev(x)===true)return true;await sleep(100)}return false};
  await send('Runtime.enable');await waitFor("!!window.__dbg");await sleep(600);

  await ev("document.getElementById('bNew').click()");await sleep(300);
  await ev("document.getElementById('pn').value='测试';document.getElementById('sGo').click()");await sleep(500);
  await ev("document.getElementById('mSkip').click()");
  for(let i=0;i<6000;i++){
    const s=await ev(`(()=>{const d=document;
      if(d.getElementById('endc').classList.contains('on'))return 'END';
      if(d.getElementById('chs').classList.contains('on'))return 'CH';return 'R'})()`);
    if(s==='END')break;
    if(s==='CH'){await ev("(()=>{const a=document.querySelectorAll('#chs .ch');a[a.length-1].click()})()");await sleep(60);continue}
    await ev("(()=>{const s=document.getElementById('mSkip');if(!s.classList.contains('act'))s.click();document.getElementById('stage').click()})()");
    await sleep(70);
  }
  await ev("(()=>{const s=document.getElementById('mSkip');if(s.classList.contains('act'))s.click()})()"); // 停快进，别干扰
  await sleep(1600);
  const geom=await ev(`(()=>{const e=document.getElementById('endc'),r=e.getBoundingClientRect(),b=document.getElementById('eB'),br=b.getBoundingClientRect();
    return JSON.stringify({endc:[r.x|0,r.y|0,r.width|0,r.height|0],btn:[br.x|0,br.y|0,br.width|0,br.height|0],
      top:document.elementsFromPoint(br.x+br.width/2,br.y+br.height/2).map(x=>x.tagName+'#'+x.id)[0],
      endName:document.getElementById('eN').textContent,
      chsOn:document.getElementById('chs').classList.contains('on'),
      toasts:document.getElementById('toast').children.length})})()`);
  console.log('ending geometry:',geom);
  const shot=await send('Page.captureScreenshot',{format:'png'});
  fs.writeFileSync('C:/Users/张宁昊/Documents/GitHub/QingXueGalGame/.claude_fixed_end.png',Buffer.from(shot.result.data,'base64'));

  const b=JSON.parse(geom).btn;
  await send('Input.dispatchMouseEvent',{type:'mousePressed',x:b[0]+b[2]/2,y:b[1]+b[3]/2,button:'left',buttons:1,clickCount:1});
  await send('Input.dispatchMouseEvent',{type:'mouseReleased',x:b[0]+b[2]/2,y:b[1]+b[3]/2,button:'left',buttons:0,clickCount:1});
  console.log('→ 回标题:',await waitFor("document.getElementById('title').classList.contains('on')",3000),
    '| 结局页关闭:',await ev("!document.getElementById('endc').classList.contains('on')"));

  await ev("document.getElementById('bNew').click()");await sleep(300);
  await ev("document.getElementById('sGo').click()");await sleep(800);
  console.log('重新开局:',await ev("JSON.stringify({cur:window.__dbg.cur().i,box:document.getElementById('box').classList.contains('on'),text:document.getElementById('tx').textContent})"));
  console.log('errors:',errors.length?errors:'none');
  ws.close();ch.kill();process.exit(0);
})().catch(e=>{console.error('FAIL',e);ch.kill();process.exit(1)});