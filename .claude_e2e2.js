const {spawn}=require('child_process');
const http=require('http');
const CHROME='C:/Program Files/Google/Chrome/Application/chrome.exe';
const PORT=9334;
const URL='file:///C:/Users/%E5%BC%A0%E5%AE%81%E6%98%8A/Documents/GitHub/QingXueGalGame/index.html';
const profile='C:/Users/张宁昊/AppData/Local/Temp/claude-cdp-profile2';
const ch=spawn(CHROME,['--headless=new','--disable-gpu','--mute-audio','--no-first-run','--no-default-browser-check',
  '--remote-debugging-port='+PORT,'--user-data-dir='+profile,'--window-size=1400,900',URL],{stdio:'ignore'});
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
function get(p){return new Promise((res,rej)=>{http.get({host:'127.0.0.1',port:PORT,path:p},r=>{let d='';r.on('data',c=>d+=c);r.on('end',()=>res(JSON.parse(d)))}).on('error',rej)})}
(async()=>{
  let list;
  for(let i=0;i<80;i++){try{list=await get('/json/list');if(list&&list.some(t=>t.type==='page'&&t.webSocketDebuggerUrl))break}catch(e){}await sleep(250)}
  const page=list.find(t=>t.type==='page');
  const ws=new WebSocket(page.webSocketDebuggerUrl);let id=0;const pend=new Map();const errors=[];
  ws.onmessage=e=>{const m=JSON.parse(e.data);
    if(m.id&&pend.has(m.id)){pend.get(m.id)(m);pend.delete(m.id);return}
    if(m.method==='Runtime.exceptionThrown'){const d=m.params.exceptionDetails;errors.push('EXC '+(d.exception&&d.exception.description||d.text)+' @'+(d.lineNumber+1))}
    if(m.method==='Log.entryAdded'&&m.params.entry.level==='error')errors.push('LOG '+m.params.entry.text);};
  await new Promise(r=>ws.onopen=r);
  const send=(method,params={})=>new Promise(r=>{const i=++id;pend.set(i,r);ws.send(JSON.stringify({id:i,method,params}))});
  const ev=async(expr)=>{const r=await send('Runtime.evaluate',{expression:expr,returnByValue:true,awaitPromise:true});if(r.result&&r.result.exceptionDetails)return 'ERR:'+(r.result.exceptionDetails.exception&&r.result.exceptionDetails.exception.description||r.result.exceptionDetails.text);return r.result.result.value};
  await send('Runtime.enable');await send('Log.enable');
  await sleep(1200);

  await ev("document.getElementById('bNew').click()");await sleep(200);
  await ev("document.getElementById('pn').value='测试';document.getElementById('sGo').click()");await sleep(300);

  const state=()=>ev(`(()=>{const d=document;
    if(d.getElementById('endc').classList.contains('on'))return 'END';
    const chs=d.getElementById('chs');
    if(chs.classList.contains('on'))return 'CHOICE:'+[...chs.querySelectorAll('.ch')].map((b,i)=>i+':'+b.textContent).join(' | ');
    if(d.getElementById('cfm').classList.contains('on'))return 'CFM';
    if(!window.__dbg)return 'NO';
    return 'RUN:'+window.__dbg.cur().i;})()`);

  let path=[],endReached=false;
  for(let i=0;i<4000;i++){
    const st=String(await state());
    if(st==='END'){endReached=true;break}
    if(st.startsWith('CHOICE:')){
      const opts=st.slice(7);path.push(opts);
      // 走低好感：总选最后一个选项
      await ev("(()=>{const a=document.querySelectorAll('#chs .ch');a[a.length-1].click()})()");
      await sleep(80);
      await ev("(()=>{const s=document.getElementById('mSkip');if(!s.classList.contains('act'))s.click()})()");
      continue;
    }
    await ev("(()=>{const s=document.getElementById('mSkip');if(!s.classList.contains('act'))s.click();const st=document.getElementById('stage');st.click()})()");
    await sleep(90);
  }
  console.log('choices seen:',path.length, '| ending reached:',endReached);
  console.log('end title:',await ev("document.getElementById('eN').textContent"),'| tag:',await ev("document.getElementById('eT').textContent"));
  console.log('ending overlay on:',await ev("document.getElementById('endc').classList.contains('on')"));
  console.log('inGame flag / waiting:',await ev("(window.__dbg?window.__dbg.cur().i:'?')"));

  // 截图结局页
  const shot=await send('Page.captureScreenshot',{format:'png'});
  require('fs').writeFileSync('C:/Users/张宁昊/Documents/GitHub/QingXueGalGame/.claude_shot_end.png',Buffer.from(shot.result.data,'base64'));

  console.log('--- 点「回到标题」---');
  const hit=await ev(`(()=>{const b=document.getElementById('eB');const r=b.getBoundingClientRect();return JSON.stringify({x:r.x,y:r.y,w:r.width,h:r.height,disabled:b.disabled})})()`);
  console.log('eB rect:',hit);
  await ev("document.getElementById('eB').click()");
  await sleep(800);
  console.log('title.on:',await ev("document.getElementById('title').classList.contains('on')"),
              'endc.on:',await ev("document.getElementById('endc').classList.contains('on')"),
              'title visible:',await ev("(document.getElementById('title').getBoundingClientRect().width>0)"));
  const shot2=await send('Page.captureScreenshot',{format:'png'});
  require('fs').writeFileSync('C:/Users/张宁昊/Documents/GitHub/QingXueGalGame/.claude_shot_title.png',Buffer.from(shot2.result.data,'base64'));

  console.log('--- 再开一局 ---');
  await ev("document.getElementById('bNew').click()");await sleep(200);
  await ev("document.getElementById('sGo').click()");await sleep(600);
  console.log('after restart, cur.i:',await ev("window.__dbg.cur().i"),'| name box:',await ev("document.getElementById('nm').textContent"));
  console.log('errors:',errors.length?errors:'none');
  ws.close();ch.kill();process.exit(0);
})().catch(e=>{console.error('FAIL',e);ch.kill();process.exit(1)});