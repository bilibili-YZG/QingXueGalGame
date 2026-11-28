const {spawn}=require('child_process');
const http=require('http'),fs=require('fs');
const CHROME='C:/Program Files/Google/Chrome/Application/chrome.exe';
const PORT=9337;
const URL='file:///C:/Users/%E5%BC%A0%E5%AE%81%E6%98%8A/Documents/GitHub/QingXueGalGame/index.html';
const profile='C:/Users/张宁昊/AppData/Local/Temp/claude-cdp-profile5';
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
    if(m.method==='Runtime.exceptionThrown'){const d=m.params.exceptionDetails;errors.push('EXC '+(d.exception&&d.exception.description||d.text))}
    if(m.method==='Log.entryAdded'&&m.params.entry.level==='error')errors.push('LOG '+m.params.entry.text);};
  await new Promise(r=>ws.onopen=r);
  const send=(method,params={})=>new Promise(r=>{const i=++id;pend.set(i,r);ws.send(JSON.stringify({id:i,method,params}))});
  const ev=async(expr)=>{const r=await send('Runtime.evaluate',{expression:expr,returnByValue:true,awaitPromise:true});if(r.result&&r.result.exceptionDetails)return 'ERR:'+(r.result.exceptionDetails.exception&&r.result.exceptionDetails.exception.description);return r.result.result.value};
  const waitFor=async(expr,ms=8000)=>{const t0=Date.now();while(Date.now()-t0<ms){if(await ev(expr)===true)return true;await sleep(100)}return false};
  await send('Runtime.enable');await send('Log.enable');
  await waitFor("!!window.__dbg");await sleep(500);

  async function shot(name){const s=await send('Page.captureScreenshot',{format:'png'});fs.writeFileSync('C:/Users/张宁昊/Documents/GitHub/QingXueGalGame/.claude_'+name+'.png',Buffer.from(s.result.data,'base64'))}
  const st=()=>ev(`(()=>{const d=document,o=s=>d.getElementById(s).classList.contains('on');return JSON.stringify({title:o('title'),end:o('endc'),eN:d.getElementById('eN').textContent})})()`);

  async function toTitleIfNeeded(){
    if(await ev("document.getElementById('endc').classList.contains('on')")===true){
      await ev("document.getElementById('eB').click()");await sleep(400);
    }
  }

  for(const eid of ['e1','e2','e3','e4','e5','e6','e7','e8','e9']){
    await toTitleIfNeeded();
    await waitFor("document.getElementById('title').classList.contains('on')");
    await ev(`(()=>{const S=window.__dbg.S;let idx=-1;for(let i=0;i<S.length;i++){if(S[i].k==='end'&&S[i].id==='${eid}'){idx=i;break}}
      const d={ver:3,i:idx,V:{pn:'测试',pg:'m',sex:'b',aff:10,chaos:0,items:3,rain:1,hub:0,club:'occult',choice:'ask',quest:1,i1:1,i2:1,i3:1,stall:1,seen:{}},bg:'10_school_night',bgm:'Mysterious1',cy:{on:false,o:'sch',e:'nrm'},label:'测试',time:Date.now()};
      localStorage.setItem('xyl_auto',JSON.stringify(d));var b=document.getElementById('bCont');b.disabled=false;b.click();return idx})()`);
    const shown=await waitFor("document.getElementById('endc').classList.contains('on')",4000);
    await sleep(1300);   // 等 fin 动画
    const before=JSON.parse(await st());
    const info=await ev(`(()=>{const e=document.getElementById('endc'),b=document.getElementById('eB'),cs=getComputedStyle(e),r=b.getBoundingClientRect();
      const cx=r.x+r.width/2,cy=r.y+r.height/2,el=document.elementFromPoint(cx,cy);
      return JSON.stringify({disp:cs.display,opa:cs.opacity,z:cs.zIndex,w:Math.round(r.width),h:Math.round(r.height),cx:Math.round(cx),cy:Math.round(cy),top:el?el.tagName+'#'+el.id:'null',toasts:document.getElementById('toast').children.length})})()`);
    console.log(eid,'shown:',shown,before,'|',info);
    const o=JSON.parse(info);
    await send('Input.dispatchMouseEvent',{type:'mousePressed',x:o.cx,y:o.cy,button:'left',buttons:1,clickCount:1});
    await send('Input.dispatchMouseEvent',{type:'mouseReleased',x:o.cx,y:o.cy,button:'left',buttons:0,clickCount:1});
    const back=await waitFor("document.getElementById('title').classList.contains('on')&&!document.getElementById('endc').classList.contains('on')",4000);
    console.log(eid,'→ 回到标题:',back,await st());
    if(eid==='e9')await shot('last_title');
  }
  console.log('errors:',errors.length?errors:'none');
  ws.close();ch.kill();process.exit(0);
})().catch(e=>{console.error('FAIL',e);ch.kill();process.exit(1)});