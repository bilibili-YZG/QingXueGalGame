const {spawn}=require('child_process');
const http=require('http');
const CHROME='C:/Program Files/Google/Chrome/Application/chrome.exe';
const PORT=9333;
const URL='file:///C:/Users/%E5%BC%A0%E5%AE%81%E6%98%8A/Documents/GitHub/QingXueGalGame/index.html';
const profile='C:/Users/张宁昊/AppData/Local/Temp/claude-cdp-profile';

const ch=spawn(CHROME,['--headless=new','--disable-gpu','--mute-audio','--no-first-run','--no-default-browser-check',
  '--remote-debugging-port='+PORT,'--user-data-dir='+profile,'--window-size=1400,900',URL],{stdio:'ignore'});

function get(path){return new Promise((res,rej)=>{http.get({host:'127.0.0.1',port:PORT,path},r=>{let d='';r.on('data',c=>d+=c);r.on('end',()=>res(JSON.parse(d)))}).on('error',rej)})}
const sleep=ms=>new Promise(r=>setTimeout(r,ms));

(async()=>{
  let list=null;
  for(let i=0;i<60;i++){try{list=await get('/json/list');if(list&&list.length&&list.some(t=>t.type==='page'&&t.webSocketDebuggerUrl))break}catch(e){}await sleep(250)}
  const page=list.find(t=>t.type==='page');
  const ws=new WebSocket(page.webSocketDebuggerUrl);
  let id=0;const pend=new Map();const errors=[];
  ws.onmessage=e=>{const m=JSON.parse(e.data);
    if(m.id&&pend.has(m.id)){pend.get(m.id)(m);pend.delete(m.id);return}
    if(m.method==='Runtime.exceptionThrown')errors.push('EXC '+(m.params.exceptionDetails.exception&&m.params.exceptionDetails.exception.description||m.params.exceptionDetails.text));
    if(m.method==='Runtime.consoleAPICalled'&&m.params.type==='error')errors.push('CONSOLE '+m.params.args.map(a=>a.value||a.description).join(' '));
    if(m.method==='Log.entryAdded'&&m.params.entry.level==='error')errors.push('LOG '+m.params.entry.text);
  };
  await new Promise(r=>ws.onopen=r);
  const send=(method,params={})=>new Promise(r=>{const i=++id;pend.set(i,r);ws.send(JSON.stringify({id:i,method,params}))});
  const ev=async(expr)=>{const r=await send('Runtime.evaluate',{expression:expr,returnByValue:true,awaitPromise:true});if(r.result&&r.result.exceptionDetails)return 'ERR:'+JSON.stringify(r.result.exceptionDetails.exception&&r.result.exceptionDetails.exception.description);return r.result.result.value};

  await send('Runtime.enable');await send('Log.enable');
  await sleep(1200);
  console.log('loaded title on?',await ev("document.getElementById('title').classList.contains('on')"));

  // 开始新游戏
  await ev("document.getElementById('bNew').click()");
  await sleep(300);
  await ev("document.getElementById('pn').value='测试';document.getElementById('sGo').click()");
  await sleep(400);
  await ev("window.__dbg.settings().skipAll=1;document.getElementById('mSkip').click()");

  // 推进到结局
  let seen=[];
  for(let i=0;i<1200;i++){
    const st=await ev(`(()=>{const d=document;
      if(d.getElementById('endc').classList.contains('on'))return 'END';
      const chs=d.getElementById('chs');
      if(chs.classList.contains('on'))return 'CHOICE:'+[...chs.querySelectorAll('.ch')].map(b=>b.textContent).join('|');
      if(d.getElementById('cfm').classList.contains('on'))return 'CFM';
      return 'RUN:'+(window.__dbg?window.__dbg.cur().i:'?');})()`);
    if(String(st).startsWith('CHOICE')){
      const label=st.slice(7);seen.push(label);
      // 选择第一项
      await ev(`(()=>{const b=document.querySelector('#chs .ch');b&&b.click()})()`);
      await sleep(120);
      continue;
    }
    if(st==='END')break;
    if(st==='CFM'){await ev("document.getElementById('cfmN').click()");await sleep(100);continue}
    await sleep(120);
  }
  console.log('choices presented:',seen.length);
  console.log('ending?',await ev("document.getElementById('endc').className"), '|', await ev("document.getElementById('eN').textContent"));
  console.log('waiting/state:',await ev("window.__dbg.cur().i"));

  // 点“回到标题”
  console.log('--- click eB ---');
  await ev("document.getElementById('eB').click()");
  await sleep(600);
  console.log('title on after eB?',await ev("document.getElementById('title').classList.contains('on')"));
  console.log('endc on after eB?',await ev("document.getElementById('endc').classList.contains('on')"));
  console.log('bgm label:',await ev("document.getElementById('nowp').textContent"));

  // 再点开始游戏看能否重开
  await ev("document.getElementById('bNew').click()");
  await sleep(300);
  console.log('setup opened?',await ev("document.getElementById('setup').classList.contains('on')"));
  await ev("document.getElementById('sGo').click()");
  await sleep(500);
  console.log('restart hint:',await ev("document.getElementById('nm').textContent+' / '+document.getElementById('tx').textContent.slice(0,20)"));

  console.log('errors:',errors.length?errors:'none');
  ws.close();ch.kill();process.exit(0);
})().catch(e=>{console.error('FAIL',e);ch.kill();process.exit(1)});