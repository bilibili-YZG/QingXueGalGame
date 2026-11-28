const {spawn}=require('child_process');
const http=require('http'),fs=require('fs');
const CHROME='C:/Program Files/Google/Chrome/Application/chrome.exe';
const PORT=9335;
const URL='file:///C:/Users/%E5%BC%A0%E5%AE%81%E6%98%8A/Documents/GitHub/QingXueGalGame/index.html';
const profile='C:/Users/张宁昊/AppData/Local/Temp/claude-cdp-profile3';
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

  async function realClick(sel){
    const r=await ev(`(()=>{const b=document.querySelector('${sel}');if(!b)return null;const q=b.getBoundingClientRect();return JSON.stringify({x:q.x+q.width/2,y:q.y+q.height/2,w:q.width,h:q.height})})()`);
    if(!r)return 'no element';
    const {x,y}=JSON.parse(r);
    await send('Input.dispatchMouseEvent',{type:'mouseMoved',x,y,buttons:0});
    await send('Input.dispatchMouseEvent',{type:'mousePressed',x,y,button:'left',buttons:1,clickCount:1});
    await send('Input.dispatchMouseEvent',{type:'mouseReleased',x,y,button:'left',buttons:0,clickCount:1});
    return 'clicked at '+x.toFixed(0)+','+y.toFixed(0);
  }
  const state=()=>ev(`(()=>{const d=document;
    const o=s=>d.getElementById(s).classList.contains('on');
    return JSON.stringify({title:o('title'),end:o('endc'),setup:o('setup'),set:o('set'),gal:o('gal'),box:o('box'),chs:o('chs'),
      endName:d.getElementById('eN').textContent,inGameLabel:d.getElementById('nm').textContent});})()`);

  // 逐个结局：伪造自动存档直接落在 END 指令前
  const res=[];
  for(const eid of ['e1','e2','e3','e4','e5','e6','e7','e8','e9']){
    await ev(`(()=>{document.getElementById('eB').click();const S=window.__dbg.S;
      let idx=-1;for(let i=0;i<S.length;i++){if(S[i].k==='end'&&S[i].id==='${eid}'){idx=i;break}}
      const d={ver:3,i:idx,V:{pn:'测试',pg:'m',sex:'b',aff:10,chaos:0,items:3,rain:1,hub:0,club:'occult',choice:'ask',quest:1,i1:1,i2:1,i3:1,stall:1,seen:{}},bg:'10_school_night',bgm:'Mysterious1',cy:{on:false,o:'sch',e:'nrm'},label:'测试',time:Date.now()};
      localStorage.setItem('xyl_auto',JSON.stringify(d));document.getElementById('bCont').click();return idx})()`);
    await sleep(700);
    const s1=JSON.parse(await state());
    // 等 fin 动画结束再真实点击
    await sleep(900);
    const clickInfo=await realClick('#eB');
    await sleep(500);
    const s2=JSON.parse(await state());
    res.push({eid,endShown:s1.end&&!s1.title,endName:s1.endName,afterTitle:s2.title,afterEndOff:!s2.end,click:clickInfo});
    console.log(eid,'| 结局显示:',s1.end&&!s1.title,'|',s1.endName,'| 回标题:',s2.title,'| 结局页已关:',!s2.end);
  }
  console.log('errors:',errors.length?errors:'none');
  fs.writeFileSync('C:/Users/张宁昊/Documents/GitHub/QingXueGalGame/.claude_res.json',JSON.stringify(res,null,1));

  // 额外：结局页按 Esc / 点击空白
  await ev(`(()=>{document.getElementById('bCont').click()})()`);await sleep(700);
  await send('Input.dispatchMouseEvent',{type:'mousePressed',x:30,y:30,button:'left',buttons:1,clickCount:1});
  await send('Input.dispatchMouseEvent',{type:'mouseReleased',x:30,y:30,button:'left',buttons:0,clickCount:1});
  await sleep(300);
  console.log('结局页点左上角后:',await state());
  ws.close();ch.kill();process.exit(0);
})().catch(e=>{console.error('FAIL',e);ch.kill();process.exit(1)});