const {spawn}=require('child_process');
const http=require('http'),fs=require('fs');
const CHROME='C:/Program Files/Google/Chrome/Application/chrome.exe';
const PORT=9339;
const URL='file:///C:/Users/%E5%BC%A0%E5%AE%81%E6%98%8A/Documents/GitHub/QingXueGalGame/index.html';
const profile='C:/Users/张宁昊/AppData/Local/Temp/claude-cdp-profile7';
const ch=spawn(CHROME,['--headless=new','--disable-gpu','--mute-audio','--no-first-run','--no-default-browser-check',
  '--remote-debugging-port='+PORT,'--user-data-dir='+profile,'--window-size=1280,720',URL],{stdio:'ignore'});
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
function get(p){return new Promise((res,rej)=>{http.get({host:'127.0.0.1',port:PORT,path:p},r=>{let d='';r.on('data',c=>d+=c);r.on('end',()=>res(JSON.parse(d)))}).on('error',rej)})}
(async()=>{
  let list;
  for(let i=0;i<80;i++){try{list=await get('/json/list');if(list&&list.some(t=>t.type==='page'&&t.webSocketDebuggerUrl))break}catch(e){}await sleep(250)}
  const page=list.find(t=>t.type==='page');
  const ws=new WebSocket(page.webSocketDebuggerUrl);let id=0;const pend=new Map();
  ws.onmessage=e=>{const m=JSON.parse(e.data);if(m.id&&pend.has(m.id)){pend.get(m.id)(m);pend.delete(m.id)}};
  await new Promise(r=>ws.onopen=r);
  const send=(method,params={})=>new Promise(r=>{const i=++id;pend.set(i,r);ws.send(JSON.stringify({id:i,method,params}))});
  const ev=async(expr)=>{const r=await send('Runtime.evaluate',{expression:expr,returnByValue:true,awaitPromise:true});if(r.result&&r.result.exceptionDetails)return 'ERR:'+(r.result.exceptionDetails.exception&&r.result.exceptionDetails.exception.description);return r.result.result.value};
  await send('Runtime.enable');
  const waitFor=async(expr,ms=8000)=>{const t0=Date.now();while(Date.now()-t0<ms){if(await ev(expr)===true)return true;await sleep(100)}return false};
  await waitFor("!!window.__dbg");await sleep(500);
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
  await sleep(2500);
  console.log(await ev(`(()=>{const g=s=>document.getElementById(s);
    const info=s=>{const e=g(s),c=getComputedStyle(e);return s+': cls='+e.className+' z='+c.zIndex+' disp='+c.display+' op='+c.opacity+' pe='+c.pointerEvents+' anim='+c.animationName+' children='+e.children.length};
    return [info('chs'),info('endc'),info('toast'),info('big'),info('cap'),'endcInner='+g('endc').innerHTML.length].join('\\n')})()`));
  const shot=await send('Page.captureScreenshot',{format:'png'});
  fs.writeFileSync('C:/Users/张宁昊/Documents/GitHub/QingXueGalGame/.claude_fail.png',Buffer.from(shot.result.data,'base64'));
  console.log('shot saved');
  ws.close();ch.kill();process.exit(0);
})().catch(e=>{console.error('FAIL',e);ch.kill();process.exit(1)});