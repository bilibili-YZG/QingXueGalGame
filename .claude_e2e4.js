const {spawn}=require('child_process');
const http=require('http'),fs=require('fs');
const CHROME='C:/Program Files/Google/Chrome/Application/chrome.exe';
const PORT=9336;
const URL='file:///C:/Users/%E5%BC%A0%E5%AE%81%E6%98%8A/Documents/GitHub/QingXueGalGame/index.html';
const profile='C:/Users/张宁昊/AppData/Local/Temp/claude-cdp-profile4';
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
  await send('Runtime.enable');await send('Log.enable');await sleep(1200);

  async function loadEnding(eid){
    return ev(`(()=>{const S=window.__dbg.S;let idx=-1;for(let i=0;i<S.length;i++){if(S[i].k==='end'&&S[i].id==='${eid}'){idx=i;break}}
      const d={ver:3,i:idx,V:{pn:'测试',pg:'m',sex:'b',aff:10,chaos:0,items:3,rain:1,hub:0,club:'occult',choice:'ask',quest:1,i1:1,i2:1,i3:1,stall:1,seen:{}},bg:'10_school_night',bgm:'Mysterious1',cy:{on:false,o:'sch',e:'nrm'},label:'测试',time:Date.now()};
      localStorage.setItem('xyl_auto',JSON.stringify(d));document.getElementById('bCont').click();return idx})()`);
  }
  const st=()=>ev(`(()=>{const d=document,o=s=>d.getElementById(s).classList.contains('on');return JSON.stringify({title:o('title'),end:o('endc'),eN:d.getElementById('eN').textContent})})()`);

  for(const eid of ['e2','e1','e2']){
    await ev("location.reload()");await sleep(1500);
    await loadEnding(eid);await sleep(1600);
    const before=await st();
    const probe=await ev(`(()=>{const b=document.getElementById('eB'),r=b.getBoundingClientRect();
      const cx=r.x+r.width/2,cy=r.y+r.height/2,el=document.elementFromPoint(cx,cy);
      return JSON.stringify({cx:Math.round(cx),cy:Math.round(cy),top:el?el.tagName+'#'+el.id+'.'+el.className:'null',eBDis:b.disabled});
    })()`);
    console.log(eid,'before:',before,'probe:',probe);
    const {cx,cy}=JSON.parse(probe);
    await send('Input.dispatchMouseEvent',{type:'mousePressed',x:cx,y:cy,button:'left',buttons:1,clickCount:1});
    await send('Input.dispatchMouseEvent',{type:'mouseReleased',x:cx,y:cy,button:'left',buttons:0,clickCount:1});
    await sleep(600);
    console.log(eid,'after click:',await st());
    // 再看 toast 残留
    console.log('toasts left:',await ev("document.getElementById('toast').children.length"));
  }
  console.log('errors:',errors.length?errors:'none');
  ws.close();ch.kill();process.exit(0);
})().catch(e=>{console.error('FAIL',e);ch.kill();process.exit(1)});