(function(){
var $=function(i){return document.getElementById(i)};
var stage=$('stage');
var TRK=['Upbeat1','Upbeat2','Upbeat3','Upbeat4','Healing1','Healing2','Mysterious1','Cozy1','Happy1','Melancholy1','Melancholy2','Funny1','Playful1'];
var TRK_ZH={Upbeat1:'明快日常一',Upbeat2:'明快日常二',Upbeat3:'活力',Upbeat4:'热闹',Healing1:'静谧治愈',Healing2:'温柔治愈',Mysterious1:'神秘',Cozy1:'温暖',Happy1:'甜蜜',Melancholy1:'雨与惆怅',Melancholy2:'遗憾',Funny1:'搞笑',Playful1:'俏皮'};
/* 老存档里存的是 1-10 的曲号，读档时按当时的曲意映射到新曲目 */
var OLD_MAP={1:'Upbeat1',2:'Healing1',3:'Healing2',4:'Melancholy1',5:'Happy1',6:'Mysterious1',7:'Cozy1',8:'Melancholy2',9:'Happy1',10:'Melancholy2'};
/* 结局卡上播放的曲子 */
var END_BGM={e1:'Happy1',e2:'Cozy1',e3:'Melancholy2',e4:'Happy1',e5:'Happy1',e6:'Melancholy2',e7:'Funny1',e8:'Funny1',e9:'Happy1',e10:'Happy1',e11:'Melancholy1',e12:'Happy1'};
var SAVE_VER=17;
function img(n){if(ASSETS&&ASSETS[n])return ASSETS[n];if(n==='tsall')return 'assets/bg/tsall.png';var d=n.indexOf('spr_')===0?'sprites':n.indexOf('cg_')===0?'cg':'bg';return 'assets/'+d+'/'+n+'.webp'}
var IS_TOUCH=('ontouchstart' in window)||navigator.maxTouchPoints>0;

/* ---------- 存储 ---------- */
function sget(k){try{return localStorage.getItem(k)}catch(e){return null}}
function sset(k,v){try{localStorage.setItem(k,v)}catch(e){}}
function sdel(k){try{localStorage.removeItem(k)}catch(e){}}
var MEM={};
function lget(k){var r=sget(k);return r!==null?r:(MEM[k]||null)}
function lset(k,v){MEM[k]=v;sset(k,v)}
function ldel(k){delete MEM[k];sdel(k)}
function jget(k,d){try{return JSON.parse(lget(k)||'null')||d}catch(e){return d}}

/* ---------- 设置 ---------- */
var DEF={vol:60,mute:0,bgPause:1,spd:60,aut:60,font:'m',opa:100,ui:'auto',rot:1,shake:1,motion:1,skipAll:0,keepMode:0,hud:1,afft:1,rdc:1,sfx:1};
var settings={};
function loadSet(){settings=Object.assign({},DEF);var st=jget('xyl_set',{});for(var k in st)if(k in DEF)settings[k]=st[k]}
loadSet();
function saveSet(){lset('xyl_set',JSON.stringify(settings))}

/* ---------- 状态 ---------- */
var V={},cur={i:0,bg:'',bgm:0,cy:{on:false,o:'sch',e:'nrm'},np:{on:false,id:'',e:'nrm',side:'l'},lbl:''};
var typing=false,tmr=null,full='',ci=0,waiting=null,auto=false,skip=false,hidden=false,busy=false,logs=[],inGame=false,autoT=null;
function tok(t){
  if(typeof t==='function')t=t(V);
  var ta=V.sex==='g'?'她':'他',zh=V.pg==='f'?'她':'他';
  return t.replace(/\{P\}/g,V.pn||'你').replace(/\{他\}|\{她\}/g,ta).replace(/\{主\}/g,zh);
}

/* ---------- 缩放 / 横置 / 手机模式 ---------- */
var SC=1,TX=0,TY=0,ROT=false,MOB=false;
function insets(){var c=getComputedStyle($('safe'));return{t:parseFloat(c.paddingTop)||0,r:parseFloat(c.paddingRight)||0,b:parseFloat(c.paddingBottom)||0,l:parseFloat(c.paddingLeft)||0}}
function fit(){
  var w=window.innerWidth,h=window.innerHeight,ins=insets();
  var portrait=h>w;
  ROT=portrait&&settings.rot==1;
  var hint=portrait&&!ROT;
  $('rot').classList.toggle('on',hint);
  var aw=w-ins.l-ins.r,ah=h-ins.t-ins.b-(hint?44:0);
  if(ROT){
    SC=Math.min(ah/1280,aw/720);
    var ww=720*SC,hh=1280*SC;
    TX=ins.l+(aw-ww)/2+ww;TY=ins.t+(ah-hh)/2;
  }else{
    SC=Math.min(aw/1280,ah/720);
    TX=ins.l+(aw-1280*SC)/2;TY=ins.t+(ah-720*SC)/2;
  }
  var r=ROT?'90deg':'0deg';
  stage.style.setProperty('--sc',SC);stage.style.setProperty('--tx',TX+'px');stage.style.setProperty('--ty',TY+'px');stage.style.setProperty('--rot',r);
  stage.style.transform='translate('+TX+'px,'+TY+'px) rotate('+r+') scale('+SC+')';
  var m=settings.ui==='mob'||(settings.ui==='auto'&&((IS_TOUCH&&Math.min(w,h)<600)||SC<0.62));
  if(m!==MOB){MOB=m;stage.classList.toggle('mob',MOB);applyLook()}
}
window.addEventListener('resize',fit);
window.addEventListener('orientationchange',function(){setTimeout(fit,250)});
if(window.visualViewport)window.visualViewport.addEventListener('resize',fit);

function applyLook(){
  var fs={s:24,m:27,l:31}[settings.font]||27;
  stage.style.setProperty('--fs',(fs+(MOB?6:0))+'px');
  stage.style.setProperty('--boxa',settings.opa/100);
  stage.classList.toggle('nomo',settings.motion==0);
  updHud();
}

/* ---------- 音乐 ---------- */
/* 曲目以曲名（文件名去扩展名）为键：MU('Upbeat1')。MU(数字) 也兼容，按 TRK 顺序取。 */
var aud=null,audN='';
function normTrk(n){
  if(typeof n==='number')return OLD_MAP[n]||TRK[n-1]||TRK[0];
  if(typeof n!=='string')return TRK[0];
  if(TRK.indexOf(n)>=0)return n;
  if(OLD_MAP[n])return OLD_MAP[n];
  if(/^\d+$/.test(n))return OLD_MAP[n]||TRK[+n-1]||TRK[0];
  return n;                                   // 未知曲名原样尝试，找不到时静音并在设置里标注
}
function trackUrls(n){var i=TRK.indexOf(n);var urls=['audio/'+n+'.mp3'];if(i>=0)urls.push('audio/'+(i+1)+'.'+n+'.mp3','audio/'+(i+1)+'.mp3');return urls}
function tvol(){return settings.mute==1?0:settings.vol/100}
function fadeOut(a){var s=setInterval(function(){try{a.volume=Math.max(0,a.volume-.06)}catch(e){}if(a.volume<=.02){clearInterval(s);a.pause()}},60)}
function playBgm(n){
  n=normTrk(n);
  if(!n||n===audN&&aud&&!aud.paused)return;
  audN=n;
  if(aud){fadeOut(aud);aud=null}
  var urls=trackUrls(n),k=0;
  var a=new Audio();a.loop=true;a.volume=0;a.preload='auto';
  a.onerror=function(){k++;if(k<urls.length){a.src=encodeURI(urls[k]);a.load();tryPlay(a)}else {$('nowp').textContent=n+'（缺失）';console.warn('BGM missing:',urls)}};
  a.src=encodeURI(urls[0]);
  aud=a;tryPlay(a);
  var s=setInterval(function(){if(aud!==a){clearInterval(s);return}var t=tvol();a.volume=Math.min(t,a.volume+.04);if(a.volume>=t)clearInterval(s)},80);
  $('nowp').textContent=n+(TRK_ZH[n]?'·'+TRK_ZH[n]:'');
  setTimeout(warmBgm,4000);
}
var warmed=false;
function warmBgm(){if(warmed)return;warmed=true;var q=['Upbeat1','Cozy1','Playful1','Healing1','Upbeat3','Mysterious1','Funny1','Healing2','Happy1','Melancholy1'],i=0;
  (function nx(){if(i>=q.length)return;var u=encodeURI(trackUrls(q[i++])[0]);fetch(u,{cache:'force-cache'}).then(function(r){return r.blob()}).then(function(){setTimeout(nx,1500)}).catch(function(){setTimeout(nx,1500)})})()}
function tryPlay(a){if(document.hidden&&settings.bgPause==1)return;var p=a.play();if(p&&p.catch)p.catch(function(){})}

/* ---- 合成音效（WebAudio，无需素材文件；音量跟随主音量/静音）---- */
var _ac=null;
function _ctx(){if(_ac)return _ac;try{var A=window.AudioContext||window.webkitAudioContext;if(A)_ac=new A()}catch(e){}return _ac}
function _tone(f,t0,d,type,g,f2){var a=_ctx();if(!a)return;var v=tvol();if(!v)return;
  var o=a.createOscillator(),n=a.createGain();o.type=type||'sine';o.frequency.setValueAtTime(f,a.currentTime+t0);
  if(f2)o.frequency.exponentialRampToValueAtTime(f2,a.currentTime+t0+d);
  var pk=Math.min(.5,(g||.15)*v*1.4);n.gain.setValueAtTime(.0001,a.currentTime+t0);n.gain.exponentialRampToValueAtTime(pk,a.currentTime+t0+.012);n.gain.exponentialRampToValueAtTime(.0001,a.currentTime+t0+d);
  o.connect(n);n.connect(a.destination);o.start(a.currentTime+t0);o.stop(a.currentTime+t0+d+.03)}
function _noise(t0,d,g,hp){var a=_ctx();if(!a)return;var v=tvol();if(!v)return;
  var len=Math.floor(a.sampleRate*d),b=a.createBuffer(1,len,a.sampleRate),x=b.getChannelData(0);for(var i=0;i<len;i++)x[i]=(Math.random()*2-1)*(1-i/len);
  var s=a.createBufferSource(),n=a.createGain(),f=a.createBiquadFilter();f.type='highpass';f.frequency.value=hp||800;s.buffer=b;n.gain.value=Math.min(.5,(g||.1)*v*1.4);
  s.connect(f);f.connect(n);n.connect(a.destination);s.start(a.currentTime+t0)}
var _sfxT={};
function sfx(n){
  if(settings.sfx==0||tvol()===0)return;
  var nw=Date.now();if(_sfxT[n]&&nw-_sfxT[n]<(n==='tick'?70:120))return;_sfxT[n]=nw;
  var a=_ctx();if(a&&a.state==='suspended'){try{a.resume()}catch(e){}}
  switch(n){
    case 'tick':_tone(1250,0,.035,'triangle',.035);break;
    case 'click':_tone(780,0,.05,'triangle',.07);break;
    case 'pop':_tone(520,0,.08,'sine',.1,880);_tone(880,.06,.08,'sine',.07);break;
    case 'pick':_tone(660,0,.07,'triangle',.1);_tone(990,.06,.12,'triangle',.1);break;
    case 'heart':_tone(784,0,.14,'sine',.12);_tone(988,.09,.14,'sine',.12);_tone(1319,.18,.28,'sine',.1);break;
    case 'down':_tone(440,0,.18,'sine',.1,300);_tone(300,.14,.26,'sine',.09,200);break;
    case 'zap':_tone(200,0,.16,'sawtooth',.08,900);_noise(0,.12,.05,2500);break;
    case 'thump':_tone(110,0,.22,'sine',.28,45);_noise(0,.1,.06,300);break;
    case 'flash':_noise(0,.28,.08,3500);_tone(1500,0,.22,'sine',.05,3000);break;
    case 'magic':_tone(392,0,.2,'sine',.1);_tone(523,.12,.2,'sine',.1);_tone(659,.24,.2,'sine',.1);_tone(784,.36,.2,'sine',.1);_tone(1047,.48,.5,'sine',.1);_noise(.1,.8,.03,5000);break;
    case 'friend':_tone(659,0,.1,'triangle',.1);_tone(988,.09,.22,'triangle',.1);break;
    case 'hit':_tone(880,0,.08,'triangle',.12);_tone(1320,.05,.14,'triangle',.1);break;
    case 'miss':_tone(180,0,.14,'square',.05,120);break;
    case 'ach':_tone(523,0,.12,'triangle',.1);_tone(659,.1,.12,'triangle',.1);_tone(784,.2,.12,'triangle',.1);_tone(1047,.3,.4,'triangle',.1);break;
    case 'end':[523,659,784,1047,784,1047,1319].forEach(function(f,i){_tone(f,i*.16,.5,'sine',.1)});break;
    case 'sad':_tone(392,0,.4,'sine',.09);_tone(330,.3,.4,'sine',.09);_tone(262,.6,.7,'sine',.09);break;
    case 'bell':_tone(1568,0,.6,'sine',.07);_tone(2093,0,.5,'sine',.04);break;
    case 'whoosh':_noise(0,.35,.05,1200);break;
    case 'rain':for(var i=0;i<14;i++)_noise(i*.07,.05,.03,5000);break;
  }
}
function applyVol(){if(aud)aud.volume=tvol()}
// 浏览器拦截自动播放时，下一次触摸/点击补播
document.addEventListener('pointerdown',function(){if(aud&&aud.paused&&!document.hidden)tryPlay(aud)},true);
document.addEventListener('visibilitychange',function(){
  if(!aud||settings.bgPause!=1)return;
  if(document.hidden)aud.pause();else tryPlay(aud);
});

/* ---------- 画面 ---------- */
var bgi=0;
function setBg(n,instant){
  if(!instant&&cur.bg&&cur.bg!==n&&inGame){if(n==='cg_storm'||/rain|storm/.test(n))sfx('rain');else if(n.indexOf('cg_')===0)sfx('bell');else sfx('whoosh')}
  cur.bg=n;
  var nx=$('bg'+(1-bgi)),pv=$('bg'+bgi);
  nx.style.backgroundImage='url("'+img(n)+'")';
  $('bgfill').style.backgroundImage='url("'+img(n)+'")';
  if(n==='tsall'||n.indexOf('cg_')===0){var tt=new Image(),fbk=n==='cg_gate'?'07_school_gate_sakura':'01_classroom_day';tt.onerror=function(){if(cur.bg!==n)return;var f='url("'+img(fbk)+'")';nx.style.backgroundImage=f;$('bgfill').style.backgroundImage=f};tt.src=img(n)}
  if(instant){nx.style.transition='none';pv.style.transition='none'}
  nx.classList.add('on');pv.classList.remove('on');
  if(instant){void nx.offsetWidth;nx.style.transition='';pv.style.transition=''}
  bgi=1-bgi;
}
/* 立绘：预载 + 缺图自动替换 + 交叉淡入 */
var EXP=['nrm','hap','shy','sur','ann','irr','dis','cry'];
var FB={hap:['shy','nrm'],shy:['hap','nrm'],sur:['nrm'],ann:['irr','nrm'],irr:['ann','dis','nrm'],dis:['irr','nrm'],cry:['dis','nrm'],nrm:['hap']};
var BAD={};
['b','g'].forEach(function(x){['sch','rst'].forEach(function(o){EXP.forEach(function(e){
  var n='spr_cyj'+x+'_'+o+'_'+e,i=new Image();
  i.onload=function(){if(!i.naturalWidth)bad(n)};i.onerror=function(){bad(n)};i.src=img(n);
})})});
['01_classroom_day','02_classroom_sunset','03_school_corridor','04_school_rooftop','05_gymnasium','06_school_library','07_school_gate_sakura','08_infirmary','09_club_room','10_school_night'].forEach(function(n){var i=new Image();i.src=img(n)});
function bad(n){if(BAD[n])return;BAD[n]=1;if(cur.cy.on)showCy();refreshTitleSprite()}
function sprName(x,o,e){
  var other=o==='sch'?'rst':'sch';
  if(V&&V.cd&&x==='b'){var pre=[e].concat(FB[e]||[],['nrm']);for(var k=0;k<pre.length;k++){var q='spr_cyjb_'+V.cd+'_'+pre[k];if(!BAD[q])return q}}
  var c=[[o,e]].concat((FB[e]||[]).map(function(f){return[o,f]}),[[other,e]],[[o,'nrm']],[[other,'nrm']]);
  for(var i=0;i<c.length;i++){var n='spr_cyj'+x+'_'+c[i][0]+'_'+c[i][1];if(!BAD[n])return n}
  return 'spr_cyj'+x+'_'+o+'_nrm';
}
var sl=0;
function showCy(){
  var s=$('spr');stage.classList.toggle('cyon',!!cur.cy.on);
  if(!cur.cy.on){s.classList.remove('on');return}
  var f=sprName(V.sex,cur.cy.o,cur.cy.e);
  var a=$('si'+sl),b=$('si'+(1-sl));
  var wasOn=s.classList.contains('on');
  if(a.dataset.k!==f){
    var swap=function(){
      b.onload=null;
      if(!wasOn){a.style.transition=b.style.transition='none'}
      b.classList.add('cur');a.classList.remove('cur');sl=1-sl;
      if(!wasOn){void b.offsetWidth;a.style.transition=b.style.transition=''}
    };
    b.onerror=function(){b.onerror=null;bad(f)};
    if(b.dataset.k!==f){b.dataset.k=f;b.src=img(f)}
    if(b.complete&&b.naturalWidth)swap();else b.onload=swap;
  }
  if(!wasOn){s.classList.remove('pop');void s.offsetWidth;s.classList.add('pop')}
  s.classList.add('on');
}

/* ---- 第二立绘位：同学左右同屏。图缺失时自动不显示，常一江保持居中 ---- */
var NPN={ljy:'李佳瑜',yxk:'杨小焜',lxt:'刘馨桐',ctr:'陈天睿',zny:'张宁远',zmy:'赵鸣远',wym:'闻一鸣',zzy:'赵子一',gp:'常爷爷'};
var NBAD={};
/* 同学立绘预载：缺图的先标记为坏图，之后不再请求 */
setTimeout(function(){Object.keys(NPN).forEach(function(id){[id,id+'x'].forEach(function(k){['nrm','hap','ann'].forEach(function(e){
  var n='spr_'+k+'_sch_'+e,i=new Image();i.onerror=function(){NBAD[n]=1};i.src=img(n)})})})},1200);
function npHide(){$('npc').classList.remove('on');stage.classList.remove('dual');stage.classList.remove('dualr')}
function npShow(){var r=cur.np.side==='r';$('npc').className='on'+(r?' r':'');stage.classList.toggle('dual',!r);stage.classList.toggle('dualr',r);npDim()}
function npDim(w){
  var on=cur.np&&cur.np.on&&$('npc').classList.contains('on');
  $('npc').classList.toggle('dim',!!(on&&w==='C'));
  $('spr').classList.toggle('dim',!!(on&&w&&w!=='C'&&w===NPN[cur.np.id]));
}
function showNp(){
  if(!cur.np||!cur.np.on||!cur.np.id){npHide();return}
  var tr=[cur.np.e,'nrm','hap'],f=null,ids=(V.swp&&V.swp[cur.np.id])?[cur.np.id+'x',cur.np.id]:[cur.np.id];
  for(var j=0;j<ids.length&&!f;j++)for(var i=0;i<tr.length;i++){var n='spr_'+ids[j]+'_sch_'+tr[i];if(!NBAD[n]){f=n;break}}
  if(!f){npHide();return}
  var im=$('npi');
  im.onerror=function(){NBAD[f]=1;im.onerror=null;im.dataset.k='';showNp()};
  im.onload=function(){npShow()};
  if(im.dataset.k!==f){im.dataset.k=f;im.src=img(f)}
  else if(im.complete&&im.naturalWidth)npShow();
}
var tLast={};
function toast(t,c){var nw=Date.now();if(tLast[t]&&nw-tLast[t]<3000)return;tLast[t]=nw;
  var d=document.createElement('div');d.className='tt'+(c?' ch2':'');d.textContent=t;$('toast').appendChild(d);
  setTimeout(function(){d.remove()},2300);
}
function fx(n){
  if(n==='shake')sfx('thump');if(n==='flash')sfx('flash');
  if(n==='shake'&&settings.shake==1){stage.classList.remove('shake');void stage.offsetWidth;stage.classList.add('shake');setTimeout(function(){stage.classList.remove('shake')},520)}
  if(n==='flash'&&settings.motion==1){var f=$('fl');f.classList.remove('go');void f.offsetWidth;f.classList.add('go')}
}
function big(t,ms,cb){$('bigt').textContent=t;var b=$('big');b.classList.remove('on');void b.offsetWidth;b.classList.add('on');setTimeout(function(){b.classList.remove('on');cb&&cb()},ms)}

/* ---------- 好感度 ---------- */
var AFF_MAX=72,CH_MAX=15;
var LV=[[0,'刚认识的同桌','{他}只知道，你是坐在旁边的新同学。'],[10,'熟悉的同桌','{他}会把吸管没碰过的那头分给你了。'],[22,'朋友','遇到麻烦，{他}会第一个想到你。'],[34,'最好的搭档','你们之间，已经不需要太多解释。'],[48,'心动','{他}看你的时候，耳尖会悄悄变红。'],[62,'非你不可','这一年里，你是{他}最重要的人。']];
function lvOf(a){var r=LV[0];LV.forEach(function(l){if(a>=l[0])r=l});return r}
function updHud(){
  var on=inGame&&settings.hud==1&&!hidden&&V&&V.aff!=null;
  $('hud').classList.toggle('on',!!on);
  if(!on)return;
  $('hudn').textContent=V.aff;$('hudl').textContent=lvOf(V.aff)[1];
}
function diff(a,c){
  if(V.aff>AFF_MAX)V.aff=AFF_MAX;
  var da=V.aff-a,dc=V.chaos-c;
  if(settings.afft==1){
    if(da>0)toast('♥ 常一江的好感度 +'+da);else if(da<0)toast('♥ 常一江的好感度 '+da);
    if(dc>0)toast('⚡ 校园混乱度 +'+dc,1);
  }
  if(da>0)sfx('heart');else if(da<0)sfx('down');if(dc>0)sfx('zap');
  if(da){var h=$('hud');h.classList.remove('bump');void h.offsetWidth;h.classList.add('bump')}
  updHud();checkStat();
}
var MEMS=[
  {k:function(v){return v.stall==1},n:'凌晨四点的秘密'},
  {k:function(v){return v.turtle==1},n:'手背上的小乌龟'},
  {k:function(v){return v.rain==1},n:'同一把伞'},
  {k:function(v){return v.club==='drama'},n:'罗密欧与朱丽叶'},
  {k:function(v){return v.improv==1},n:'台本外的那句话'},
  {k:function(v){return v.soda==1},n:'桂花味的汽水'},
  {k:function(v){return v.bake==1},n:'分成两半的奶油卷'},
  {k:function(v){return v.sea==1},n:'去看海的约定'},
  {k:function(v){return v.outfit>0},n:'第一套合身的衣服'},
  {k:function(v){return v.choice==='ask'&&v.aff>=B_MID},n:'“我想听你自己的想法”'}
];
function openAff(){
  if(!inGame)return;
  var a=V.aff||0,l=lvOf(a);
  $('affn').textContent=a;$('affm').textContent='/ '+AFF_MAX;
  var bar=$('affbar');bar.innerHTML='<i style="width:'+Math.max(0,Math.min(100,a/AFF_MAX*100))+'%"></i>';
  LV.slice(1).forEach(function(x){var s=document.createElement('s');s.style.left=(x[0]/AFF_MAX*100)+'%';s.title=x[1];bar.appendChild(s)});
  $('affl').textContent=l[1];$('affd').textContent=tok(l[2]);
  var nx=LV.filter(function(x){return x[0]>a})[0];
  if(nx)$('affd').textContent+='（再 +'+(nx[0]-a)+' 达到「'+nx[1]+'」）';
  $('affd').textContent+='　默契 '+(V.mgt||0)+'（小游戏越准越高，默契≥8 能在关键处补足好感）';
  var B=V.club==='occult';$('affB').style.display=B?'':'none';
  if(B){
    var c=V.chaos||0,cb=$('chbar');
    cb.innerHTML='<i style="width:'+Math.min(100,c/CH_MAX*100)+'%"></i><s style="left:'+(CAUGHT/CH_MAX*100)+'%" title="警戒线"></s>';
    $('chd').textContent=c+' / '+CH_MAX+'　'+(c>=CAUGHT?'教导主任已经注意到你们了！':c>=5?'有点可疑……再闹下去要出事。':'风平浪静。');
    var it=$('items');it.innerHTML='';
    if(V.quest){[['i1','天台的晨露'],['i2','最古老的书签'],['i3','第一个进球']].forEach(function(x){var d=document.createElement('span');d.className='chip'+(V[x[0]]?' ok':'');d.textContent=(V[x[0]]?'✓ ':'')+x[1];it.appendChild(d)})}
    else{var d=document.createElement('span');d.className='chip';d.textContent='尚未知晓';it.appendChild(d)}
  }
  var m=$('mems');m.innerHTML='';
  MEMS.forEach(function(x){var d=document.createElement('span'),ok=x.k(V);d.className='chip'+(ok?' ok':'');d.textContent=ok?x.n:'？？？';m.appendChild(d)});
  $('affi').src=img(sprName(V.sex||'b',cur.cy.o||'sch',a>=48?'shy':a>=22?'hap':'nrm'));
  openScr('affp');
}

/* ---------- 成就 ---------- */
var ACHS=[
 {id:'day1',n:'转学第一天',d:'在高二(4)班度过第一天'},
 {id:'essay',n:'第一杯',d:'帮常一江写完八百字作文',h:1},
 {id:'soy',n:'豆浆之交',d:'请常一江喝一杯豆浆'},
 {id:'secret',n:'凌晨四点的秘密',d:'在天台听见早点铺的秘密'},
 {id:'turtle',n:'手背上的乌龟',d:'在图书馆留下一件作品',h:1},
 {id:'trick',n:'邪教投篮',d:'用奇怪的姿势赢下一球',h:1},
 {id:'umbrella',n:'一把伞，两个人',d:'雨天没有丢下他'},
 {id:'drama',n:'罗密欧登场',d:'加入戏剧社'},
 {id:'occult',n:'第七号试验品',d:'加入超自然现象研究会'},
 {id:'improv',n:'台本里没有这句',d:'在舞台上说出真心话',h:1},
 {id:'hands',n:'手握手的投篮',d:'和{他}一起投进第一个球',h:1},
 {id:'caught',n:'被抓现行',d:'把校园搞得太乱，被教导主任逮住',h:1},
 {id:'boom',n:'豪华加强版',d:'选择社长没测试过的那一版',h:1},
 {id:'aff15',n:'心动信号',d:'好感度达到 48'},
 {id:'aff22',n:'满格的心',d:'好感度达到上限 72'},
 {id:'shop',n:'凌晨四点的学徒',d:'加入常家豆浆铺的校外线'},
 {id:'routeC',n:'豆浆铺的掌柜们',d:'达成校外线的全部 2 个结局'},
 {id:'save',n:'时间旅行者',d:'第一次手动存档'},
 {id:'first',n:'故事的一种结局',d:'达成任意一个结局'},
 {id:'true',n:'晴雨之间',d:'达成真结局'},
 {id:'routeA',n:'戏剧社毕业生',d:'达成日常线的全部 3 个结局'},
 {id:'routeB',n:'研究会毕业生',d:'达成性转线的全部 6 个结局'},
 {id:'all',n:'学院路物语',d:'达成全部 12 个结局'}
];
function achGot(){return jget('xyl_ach',{})}
function unlock(id){
  var g=achGot();if(g[id])return;
  var a=ACHS.filter(function(x){return x.id===id})[0];if(!a)return;
  g[id]=Date.now();lset('xyl_ach',JSON.stringify(g));
  sfx('ach');var d=document.createElement('div');d.className='tt ach';d.innerHTML='<em>🏆 成就解锁</em><span></span>';d.lastChild.textContent=a.n;$('toast').appendChild(d);
  setTimeout(function(){d.remove()},3300);
}
function checkStat(){if(!inGame)return;if(V.aff>=48)unlock('aff15');if(V.aff>=AFF_MAX)unlock('aff22')}
function openAch(){
  var g=achGot(),n=0,box=$('achg');box.innerHTML='';
  ACHS.forEach(function(a){
    var ok=!!g[a.id];if(ok)n++;
    var d=document.createElement('div');d.className='ac'+(ok?' ok':'');
    d.innerHTML='<div class="md">'+(ok?'★':'?')+'</div><div><h3></h3><p></p></div>';
    d.querySelector('h3').textContent=ok||!a.h?a.n:'隐藏成就';
    d.querySelector('p').textContent=ok||!a.h?a.d.replace(/\{他\}/g,'常一江')+(ok?'　·　'+new Date(g[a.id]).toLocaleDateString():''):'达成后揭晓';
    box.appendChild(d);
  });
  $('achc').textContent='已解锁 '+n+' / '+ACHS.length;
  $('achb').style.width=(n/ACHS.length*100)+'%';
  openScr('achp');
}

/* ---------- 已读记录 ---------- */
var RD=new Uint8Array(S.length),rdDirty=false,rdT=null;
(function(){var r=jget('xyl_read',null);if(r&&r.n===S.length&&r.d){for(var i=0;i<r.d.length&&i<S.length;i++)RD[i]=r.d.charCodeAt(i)===49?1:0}})();
function saveRead(){rdT=null;var s='';for(var i=0;i<RD.length;i++)s+=RD[i]?'1':'0';lset('xyl_read',JSON.stringify({n:S.length,d:s}))}
function markRead(i){if(RD[i])return;RD[i]=1;if(!rdT)rdT=setTimeout(saveRead,1500)}

/* ---------- 文字 ---------- */
function stopSkip(){skip=false;$('mSkip').classList.remove('act')}
function say(w,t,idx){
  var wasRead=RD[idx];
  if(skip&&settings.skipAll!=1&&!wasRead){stopSkip();toast('到达未读剧情，快进已停止',1)}
  markRead(idx);
  sfx('tick');var name=w===''?'':w==='P'?(V.pn||'你'):w==='C'?'常一江':w;
  t=tok(t);npDim(w===''?'':w==='P'?'P':w);
  logs.push({n:name,t:t});if(logs.length>150)logs.shift();
  $('box').classList.add('on');$('menu').classList.add('on');updHud();
  var nm=$('nm');nm.textContent=name;nm.className=name?'':'none';
  $('tx').className=(name?'':'nar')+(wasRead&&settings.rdc==1?' rd':'');
  full=t;ci=0;$('tx').textContent='';typing=true;$('nx').style.visibility='hidden';
  clearInterval(tmr);
  var sp=settings.spd>=100?0:Math.max(8,70-settings.spd*.62);
  if(skip)sp=0;
  if(sp===0){doneTyping();return}
  tmr=setInterval(function(){
    ci++;$('tx').textContent=full.slice(0,ci);
    if(ci>=full.length)doneTyping();
  },sp);
}
function autoDelay(len){return 500+len*(120-settings.aut)}
function doneTyping(){
  clearInterval(tmr);typing=false;$('tx').textContent=full;$('nx').style.visibility='visible';
  waiting='say';schedule();
}
function schedule(){
  clearTimeout(autoT);
  if(waiting!=='say'||typing||anyOpen())return;
  if(skip)autoT=setTimeout(adv,55);
  else if(auto)autoT=setTimeout(adv,autoDelay(full.length));
}
function adv(){
  clearTimeout(autoT);
  if(busy)return;
  if(typing){doneTyping();return}
  if(waiting==='say'){waiting=null;run()}
  else if(waiting==='cap'){endCap()}
  else if(waiting==='msg'&&$('ph').onclick){$('ph').onclick({stopPropagation:function(){}})}
}

/* ---------- 引擎 ---------- */
var capT=null;
function endCap(){if(waiting!=='cap')return;clearTimeout(capT);waiting=null;$('cap').classList.remove('on');run()}
function run(){
  var g=0;
  while(g++<2000){
    var idx=cur.i,c=S[idx];
    if(!c)return;
    cur.i++;
    switch(c.k){
      case 'say':say(c.w,typeof c.t==='function'?c.t(V):c.t,idx);return;
      case 'bg':setBg(c.n);break;
      case 'bgm':cur.bgm=c.n;playBgm(c.n);break;
      case 'cy':cur.cy.on=true;if(c.o)cur.cy.o=c.o;var ee=typeof c.e==='function'?c.e(V):c.e;if(ee)cur.cy.e=ee;showCy();break;
      case 'cyoff':cur.cy.on=false;showCy();break;
      case 'np':cur.np={on:true,id:c.id,e:c.e||'nrm',side:c.side||'l'};showNp();break;
      case 'npe':if(cur.np&&cur.np.on){cur.np.e=c.e;showNp()}break;
      case 'npoff':cur.np.on=false;showNp();break;
      case 'swp':V.swp=V.swp||{};V.swp[c.id]=c.on?1:0;if(cur.np&&cur.np.on&&cur.np.id===c.id){$('npi').dataset.k='';showNp()}break;
      case 'fx':fx(c.n);break;
      case 'do':var a=V.aff,k=V.chaos;c.f(V);diff(a,k);break;
      case 'ach':unlock(c.id);break;
      case 'fr':V.frl=V.frl||{};if(!V.frl[c.n]){V.frl[c.n]=1;V.fr=(V.fr||0)+1;toast('👥 新好友：'+c.n,1);sfx('friend')}break;
      case 'goto':cur.i=L[c.l];break;
      case 'if':if(c.f(V))cur.i=L[c.l];break;
      case 'cap':
        $('box').classList.remove('on');$('menu').classList.remove('on');
        $('cA').textContent=c.a;$('cB').textContent=c.b;$('cap').classList.add('on');
        waiting='cap';capT=setTimeout(endCap,skip?300:2600);
        cur.lbl=c.a+'·'+c.b;autoSave();
        return;
      case 'ts':
        busy=true;sfx('magic');fx('flash');fx('shake');big('变身！',1800,null);
        setTimeout(function(){V.sex='g';showCy();toast('⚠ 常一江变成了女生……！',1)},520);
        setTimeout(function(){busy=false;run()},1900);return;
      case 'unts':
        busy=true;sfx('magic');fx('flash');fx('shake');big('变回！',1800,null);
        setTimeout(function(){V.sex='b';showCy()},520);
        setTimeout(function(){busy=false;run()},1900);return;
      case 'msg':showMsg(c);return;
      case 'mg':showMg(c);return;
      case 'choice':showChoice(c);return;
      case 'end':showEnd(c.id);return;
    }
  }
}
var mgT=null;
function showMg(c){
  waiting='mg';stopSkip();auto=false;$('mAuto').classList.remove('act');clearInterval(mgT);
  $('box').classList.remove('on');$('menu').classList.remove('on');$('spr').classList.remove('on');
  var el=$('mg'),m=$('mgm'),z=$('mgz'),R=c.n||5,hits=0,rd=0,pos=0,dir=1,zl=0,zw=24,sp=settings.motion==0?.7:1.3,lock=false;
  $('mgt').textContent=c.t;$('mgh').textContent=c.h;
  function nz(){zl=8+Math.random()*(84-zw);z.style.left=zl+'%';z.style.width=zw+'%'}
  function info(t){$('mgs').textContent=t}
  function fin(){clearInterval(mgT);V.mg=hits;V.mgt=(V.mgt||0)+hits;var bo=hits>=R-1?3:hits>=3?2:hits>=2?1:0;if(bo){var a0=V.aff,k0=V.chaos;V.aff+=bo;diff(a0,k0)}info(hits>=R-1?'完美！':hits>=2?'不错！':'下次加油～');
    setTimeout(function(){el.classList.remove('on');waiting=null;logs.push({n:'',t:'🎮 '+c.t+'：'+hits+'/'+R,c:1});run()},900)}
  function hit(){if(lock)return;var ok=pos>=zl&&pos<=zl+zw;if(ok)hits++;sfx(ok?'hit':'miss');rd++;info((ok?'命中！':'偏了…')+'　'+rd+'/'+R);
    if(rd>=R){lock=true;fin();return}zw=Math.max(12,zw-2);sp+=.22;nz()}
  $('mgbtn').onclick=function(e){e.stopPropagation();hit()};
  $('mgsk').onclick=function(e){e.stopPropagation();if(lock)return;lock=true;hits=Math.floor(R/2);fin()};
  nz();info('准备好了吗？　0/'+R);el.classList.add('on');
  mgT=setInterval(function(){pos+=dir*sp;if(pos>=98){pos=98;dir=-1}if(pos<=0){pos=0;dir=1}m.style.left=pos+'%'},16);
}
function showMsg(c){
  waiting='msg';stopSkip();auto=false;$('mAuto').classList.remove('act');
  $('box').classList.remove('on');$('menu').classList.remove('on');$('spr').classList.remove('on');
  var m=$('phm'),k=0;m.innerHTML='';$('pht').textContent=c.t;$('ph').classList.add('on');
  function nxt(){
    if(k>=c.m.length){$('ph').classList.remove('on');$('ph').onclick=null;waiting=null;run();return}
    var x=c.m[k++],d=document.createElement('div'),me=x[0]==='P',tx=(x[0]!=='P'&&x[0]!=='C'?x[0]+'：':'')+tok(x[1]);
    d.className='bb '+(me?'r':'l');d.textContent=tx;m.appendChild(d);
    while(m.scrollHeight>m.clientHeight&&m.children.length>1)m.removeChild(m.firstChild);
    logs.push({n:me?(V.pn||'你'):(x[0]==='C'?'常一江':x[0]),t:'📱 '+tx});
  }
  $('ph').onclick=function(e){e.stopPropagation();nxt()};nxt();
}
function showChoice(c){
  if(!V.dice&&c.opts.some(function(o){return o.rnd})){V.dice=1;setTimeout(function(){toast('🎲 带骰子的选项，有小概率触发意外',1)},400)}
  waiting='choice';sfx('pop');var box=$('chs');box.innerHTML='';
  if(settings.keepMode!=1){stopSkip();auto=false;$('mAuto').classList.remove('act')}
  c.opts.filter(function(o){return !o.show||o.show(V)}).forEach(function(o){
    var b=document.createElement('button');b.className='ch';b.textContent=tok(o.t)+(o.rnd?' 🎲':'');
    b.onclick=function(e){
      e.stopPropagation();sfx('pick');
      box.classList.remove('on');waiting=null;
      logs.push({n:'',t:'▶ '+tok(o.t),c:1});
      var a=V.aff,k=V.chaos;if(o.f)o.f(V);diff(a,k);
      var tg=o.l;if(o.rnd&&Math.random()<o.rnd[0]){tg=o.rnd[1];toast('🎲 意外发生了！',1)}cur.i=L[tg];run();
    };
    box.appendChild(b);
  });
  box.classList.add('on');$('menu').classList.remove('on');
  if(!IS_TOUCH){var f=box.querySelector('.ch');if(f)f.focus()}
}
function endsGot(){return jget('xyl_end',{})}
function showEnd(id){
  var e=ENDINGS[id];
  var got=endsGot();got[id]=1;lset('xyl_end',JSON.stringify(got));
  $('box').classList.remove('on');$('menu').classList.remove('on');$('spr').classList.remove('on');$('hud').classList.remove('on');
  var n=Object.keys(got).length,T=Object.keys(ENDINGS).length;
  $('eT').textContent='ENDING · '+e.tag;$('eN').textContent=e.n;
  $('eG').textContent='已达成 '+n+' / '+T+' 个结局';
  $('eC').textContent=n===T?'全部结局达成！感谢游玩。':'还有别的可能性等着你……';
  $('endc').classList.add('on');
  sfx(['e3','e6','e11'].indexOf(id)>=0?'sad':'end');
  if(END_BGM[id])playBgm(END_BGM[id]);
  stopSkip();auto=false;$('mAuto').classList.remove('act');
  waiting='end';
  unlock('first');
  if(id==='e9')unlock('true');
  if(got.e1&&got.e2&&got.e3)unlock('routeA');
  if(['e4','e5','e6','e7','e8','e9'].every(function(k){return got[k]}))unlock('routeB');
  if(got.e10&&got.e11)unlock('routeC');
  if(n===T)unlock('all');
}

/* ---------- 面板 ---------- */
var PANELS=['log','sl','gal','set','setup','affp','achp'];
function anyOpen(){return PANELS.some(function(i){return $(i).classList.contains('on')})||$('qm').classList.contains('on')||$('cfm').classList.contains('on')}
function openScr(id){clearTimeout(autoT);$('qm').classList.remove('on');$(id).classList.add('on');var p=$(id).querySelector('.panel');if(p&&id!=='log')p.scrollTop=0}
function closeScr(id){$(id).classList.remove('on');if(id==='set')stopPreview();schedule()}
function hideScr(){PANELS.forEach(function(i){$(i).classList.remove('on')});$('qm').classList.remove('on');stopPreview()}

/* ---------- 存档 ---------- */
function snapshot(){return JSON.stringify({ver:SAVE_VER,i:cur.i,V:V,bg:cur.bg,bgm:cur.bgm,cy:cur.cy,np:cur.np,label:cur.lbl||'序章',logs:logs.slice(-50),time:Date.now()})}
function autoSave(){if(inGame)lset('xyl_auto',snapshot())}
function validSave(raw){try{var d=JSON.parse(raw);return d&&d.ver===SAVE_VER?d:null}catch(e){return null}}
function restore(raw){
  var d=validSave(raw);if(!d)return;if(d.logs)logs=d.logs;
  V=d.V;cur.i=d.i;cur.cy=d.cy;cur.np=d.np||{on:false,id:'',e:'nrm',side:'l'};cur.bgm=d.bgm;cur.lbl=d.label;
  hideScr();$('title').classList.remove('on');$('endc').classList.remove('on');$('chs').classList.remove('on');$('cap').classList.remove('on');
  inGame=true;waiting=null;busy=false;logs=d.logs||[];hidden=false;$('box').style.visibility='';$('menu').style.visibility='';
  setBg(d.bg,true);showCy();showNp();if(d.bgm){audN='';playBgm(normTrk(d.bgm))}
  updHud();run();
}
function slots(mode){
  $('slh').textContent=mode==='save'?'存档':'读档';
  var g=$('slots');g.innerHTML='';
  for(var n=1;n<=6;n++)(function(n){
    var raw=lget('xyl_s'+n),d=raw?validSave(raw):null,old=raw&&!d;
    var b=document.createElement('button');b.className='slot'+(!d&&mode==='load'?' empty':'');
    b.innerHTML='<div class="th"></div><div class="in"><b>存档 '+n+'</b><span></span><span></span></div>';
    var sp=b.querySelectorAll('span');
    if(d){
      b.querySelector('.th').style.backgroundImage='url("'+img(d.bg||'07_school_gate_sakura')+'")';
      sp[0].textContent=d.label+'　'+(d.V.pn||'');sp[1].textContent=new Date(d.time).toLocaleString();
      var em=document.createElement('em');em.textContent='♥ '+(d.V.aff||0);b.appendChild(em);
    }else sp[0].textContent=old?'旧版本存档（剧本已更新，无法读取）':'（空）';
    b.onclick=function(){
      if(mode==='save'){
        if(!inGame)return;
        var go=function(){lset('xyl_s'+n,snapshot());toast('已存入存档 '+n);unlock('save');slots('save')};
        if(raw)confirmBox('覆盖存档 '+n+'？',go);else go();
      }else if(d){restore(raw)}
    };
    g.appendChild(b);
  })(n);
  openScr('sl');
}

/* ---------- 确认框 ---------- */
var cfmCb=null;
function confirmBox(t,cb){$('cfmt').textContent=t;cfmCb=cb;$('cfm').classList.add('on')}
$('cfmY').onclick=function(e){e.stopPropagation();$('cfm').classList.remove('on');var c=cfmCb;cfmCb=null;c&&c()};
$('cfmN').onclick=function(e){e.stopPropagation();$('cfm').classList.remove('on');cfmCb=null};

/* ---------- 标题 ---------- */
function refreshTitleSprite(){$('tsp').src=img(sprName('b','rst','hap'))}
(function(){
  setBg('07_school_gate_sakura',true);
  $('tbg').style.backgroundImage='url("'+img('07_school_gate_sakura')+'")';
  refreshTitleSprite();
  var t=$('title');
  for(var i=0;i<16;i++){var p=document.createElement('i');p.className='petal';p.style.left=(Math.random()*110)+'%';p.style.animationDuration=(7+Math.random()*7)+'s';p.style.animationDelay=(-Math.random()*12)+'s';t.insertBefore(p,t.querySelector('.ttl'))}
  playBgm('Healing2');   // 标题曲：首次加载会被浏览器拦截，点击后由 pointerdown 补播
})();
function refreshTitle(){
  var got=endsGot(),ag=achGot();
  $('tft').textContent='结局 '+Object.keys(got).length+' / '+Object.keys(ENDINGS).length+'　成就 '+Object.keys(ag).length+' / '+ACHS.length;
  $('bCont').disabled=!validSave(lget('xyl_auto'));
}
function toTitle(){
  inGame=false;waiting=null;busy=false;stopSkip();auto=false;$('mAuto').classList.remove('act');clearTimeout(autoT);clearInterval(tmr);
  hidden=false;$('box').style.visibility='';$('menu').style.visibility='';
  clearInterval(mgT);$('mg').classList.remove('on');hideScr();$('ph').classList.remove('on');$('endc').classList.remove('on');$('box').classList.remove('on');$('menu').classList.remove('on');$('chs').classList.remove('on');$('cap').classList.remove('on');$('spr').classList.remove('on');$('hud').classList.remove('on');
  setBg('07_school_gate_sakura');$('title').classList.add('on');refreshTitle();
  if(aud){fadeOut(aud);aud=null;audN=''}
  playBgm('Healing2');
}
refreshTitle();
var pg='m';
function setHint(){
  $('cp').innerHTML=pg==='m'
   ?'你（男生）× 常一江（男生）<br>开局是【双男主】。至于以后会不会变……要看你选哪个社团。'
   :'你（女生）× 常一江（男生）<br>开局是【男女主】。至于以后会不会变……要看你选哪个社团。';
}
$('bNew').onclick=function(){openScr('setup');setHint();if(!IS_TOUCH)$('pn').focus();playBgm('Upbeat1')};
$('sBack').onclick=function(){closeScr('setup')};
$('gm').onclick=function(){pg='m';$('gm').classList.add('on');$('gf').classList.remove('on');setHint()};
$('gf').onclick=function(){pg='f';$('gf').classList.add('on');$('gm').classList.remove('on');setHint()};
$('pn').addEventListener('keydown',function(e){if(e.key==='Enter'){this.blur()}});
$('sGo').onclick=function(){
  var n=$('pn').value.trim();
  if(!n){toast('请先设置你的名字',1);$('pn').style.outline='2px solid #ff9fbd';$('pn').focus();return}
  $('pn').style.outline='';$('pn').blur();
  V={pn:n,pg:pg,sex:'b'};
  hideScr();$('title').classList.remove('on');
  cur={i:L.start,bg:'',bgm:0,cy:{on:false,o:'sch',e:'nrm'},np:{on:false,id:'',e:'nrm',side:'l'},lbl:'序章'};inGame=true;logs=[];hidden=false;
  $('spr').classList.remove('on');
  run();
};
$('bCont').onclick=function(){var r=lget('xyl_auto');if(r)restore(r)};
$('bLoad').onclick=function(){slots('load')};
$('bSet').onclick=function(){openSet()};
$('bAch').onclick=openAch;
$('bEnd').onclick=function(){
  var got=endsGot();
  var g=$('galg');g.innerHTML='';var n=0;
  Object.keys(ENDINGS).forEach(function(k){
    var e=ENDINGS[k],ok=got[k];if(ok)n++;
    var d=document.createElement('div');d.className='gc'+(ok?' ok':'');
    d.innerHTML='<small>'+e.tag+'</small><h3>'+(ok?e.n:'？？？？')+'</h3><p>'+e.hint.replace(/\{他\}|\{她\}/g,'常一江')+'</p>';
    g.appendChild(d);
  });
  $('galc').textContent='已达成 '+n+' / '+Object.keys(ENDINGS).length;
  openScr('gal');
};
document.addEventListener('click',function(e){var t=e.target;if(t&&t.closest&&t.closest('button')&&!t.closest('#chs'))sfx('click')},true);
document.querySelectorAll('[data-close]').forEach(function(b){b.onclick=function(e){e.stopPropagation();closeScr(b.dataset.close);if(b.dataset.close==='achp'||b.dataset.close==='gal'||b.dataset.close==='set')refreshTitle()}});
$('eB').onclick=toTitle;

/* ---------- 游戏内菜单 ---------- */
function stop(f){return function(e){e.stopPropagation();f.call(this,e)}}
function setHidden(h){hidden=h;$('box').style.visibility=h?'hidden':'';$('menu').style.visibility=h?'hidden':'';updHud()}
$('mTitle').onclick=stop(function(){confirmBox('回到标题画面？（章节开头会自动存档）',toTitle)});
$('mLog').onclick=stop(function(){
  var l=$('logl');l.innerHTML='';
  logs.forEach(function(x){var p=document.createElement('p');if(x.c)p.className='cho';p.innerHTML=(x.n?'<b></b>':'')+'<span></span>';if(x.n)p.firstChild.textContent=x.n;p.lastChild.textContent=x.t;l.appendChild(p)});
  openScr('log');var pn=$('log').firstChild;pn.scrollTop=pn.scrollHeight;
});
$('mSave').onclick=stop(function(){slots('save')});
$('mLoad').onclick=stop(function(){slots('load')});
$('mSet').onclick=stop(function(){openSet()});
$('mAch').onclick=stop(openAch);
$('mAff').onclick=stop(openAff);
$('hud').onclick=stop(openAff);
$('hud').onkeydown=function(e){if(e.key==='Enter'||e.key===' '){e.preventDefault();e.stopPropagation();openAff()}};
$('mAuto').onclick=stop(function(){auto=!auto;stopSkip();this.classList.toggle('act',auto);if(auto&&waiting==='say'&&!typing)adv()});
$('mSkip').onclick=stop(function(){skip=!skip;auto=false;$('mAuto').classList.remove('act');this.classList.toggle('act',skip);if(skip&&(waiting==='say'||typing))adv()});
$('mHide').onclick=stop(function(){setHidden(true)});
$('mMore').onclick=stop(function(){$('qm').classList.add('on');clearTimeout(autoT)});
document.querySelectorAll('#qm [data-q]').forEach(function(b){b.onclick=function(e){e.stopPropagation();$('qm').classList.remove('on');if(b.dataset.q)$(b.dataset.q).click();else schedule()}});
$('qm').onclick=function(e){if(e.target===this){e.stopPropagation();this.classList.remove('on');schedule()}};

/* ---------- 设置面板 ---------- */
function syncSet(){
  ['vol','spd','aut','opa'].forEach(function(k){$(k).value=settings[k]});
  $('volv').textContent=settings.vol;
  $('spdv').textContent=settings.spd>=100?'瞬间':settings.spd;
  $('autv').textContent='约'+(autoDelay(20)/1000).toFixed(1)+'秒/句';
  $('opav').textContent=settings.opa+'%';
  document.querySelectorAll('#set .seg[data-k]').forEach(function(s){
    var k=s.dataset.k;s.querySelectorAll('button').forEach(function(b){b.classList.toggle('on',String(settings[k])===b.dataset.v)});
  });
  var fsOk=!!(document.documentElement.requestFullscreen||document.documentElement.webkitRequestFullscreen);
  $('fsRow').style.display=fsOk?'':'none';
  $('fsB').textContent=(document.fullscreenElement||document.webkitFullscreenElement)?'退出全屏':'进入全屏';
}
function applyAll(){saveSet();applyVol();applyLook();fit();syncSet();updHud()}
['vol','spd','aut','opa'].forEach(function(k){
  $(k).oninput=function(){settings[k]=+this.value;applyAll();if(k==='spd'||k==='aut')startPreview()};
  $(k).addEventListener('click',function(e){e.stopPropagation()});
});
document.querySelectorAll('#set .seg[data-k]').forEach(function(s){
  s.querySelectorAll('button').forEach(function(b){b.onclick=function(e){
    e.stopPropagation();var k=s.dataset.k,v=b.dataset.v;
    settings[k]=typeof DEF[k]==='number'?+v:v;applyAll();
  }});
});
document.querySelectorAll('#set .tab').forEach(function(t){t.onclick=function(e){
  e.stopPropagation();
  document.querySelectorAll('#set .tab').forEach(function(x){x.classList.toggle('on',x===t)});
  document.querySelectorAll('#set .pane').forEach(function(p){p.classList.toggle('on',p.id===t.dataset.t)});
  if(t.dataset.t==='pT')startPreview();else stopPreview();
}});
var pvT=null,PV='九月的风里，还夹着一点没来得及收走的夏天。靠窗的位置上，常一江又睡着了。';
function startPreview(){
  stopPreview();var el=$('pvw'),i=0;el.textContent='';
  var sp=settings.spd>=100?0:Math.max(8,70-settings.spd*.62);
  (function step(){
    if(sp===0||i>=PV.length){el.textContent=PV;pvT=setTimeout(startPreview,autoDelay(PV.length));return}
    i++;el.textContent=PV.slice(0,i);pvT=setTimeout(step,sp);
  })();
}
function stopPreview(){clearTimeout(pvT);pvT=null}
function openSet(){syncSet();openScr('set');if($('pT').classList.contains('on'))startPreview()}
$('pvw').style.backgroundImage='linear-gradient(180deg,rgba(43,35,84,calc(.84*var(--boxa))),rgba(28,22,56,calc(.92*var(--boxa)))),url("'+img('01_classroom_day')+'")';
$('fsB').onclick=stop(function(){
  var d=document,el=d.documentElement;
  if(d.fullscreenElement||d.webkitFullscreenElement){(d.exitFullscreen||d.webkitExitFullscreen).call(d)}
  else{var p=(el.requestFullscreen||el.webkitRequestFullscreen).call(el);
    var lock=function(){try{screen.orientation&&screen.orientation.lock&&screen.orientation.lock('landscape').catch(function(){})}catch(e){}};
    if(p&&p.then)p.then(lock).catch(function(){});else lock();}
});
document.addEventListener('fullscreenchange',function(){syncSet();setTimeout(fit,100)});
document.addEventListener('webkitfullscreenchange',function(){syncSet();setTimeout(fit,100)});
$('rsSet').onclick=stop(function(){confirmBox('把所有设置恢复为默认值？',function(){settings=Object.assign({},DEF);applyAll();toast('设置已恢复默认')})});
$('rsRead').onclick=stop(function(){confirmBox('清除已读记录？之后“仅已读”快进会从头计算。',function(){RD=new Uint8Array(S.length);ldel('xyl_read');toast('已读记录已清除')})});
$('rsAll').onclick=stop(function(){confirmBox('清除全部存档、结局和成就？此操作无法撤销。',function(){
  ['xyl_auto','xyl_end','xyl_ach','xyl_read','xyl_s1','xyl_s2','xyl_s3','xyl_s4','xyl_s5','xyl_s6'].forEach(ldel);
  RD=new Uint8Array(S.length);refreshTitle();toast('数据已清除');
})});

/* ---------- 输入 ---------- */
stage.addEventListener('click',function(){
  if(anyOpen())return;
  if(hidden){setHidden(false);return}
  if(!inGame||$('title').classList.contains('on'))return;
  if(waiting==='say'||typing||waiting==='cap')adv();
});
stage.addEventListener('wheel',function(e){
  if(!inGame||anyOpen()||$('title').classList.contains('on'))return;
  if(e.deltaY<-20&&logs.length)$('mLog').click();
  else if(e.deltaY>20&&(waiting==='say'||typing))adv();
},{passive:true});
document.addEventListener('keydown',function(e){
  if(e.target&&e.target.tagName==='INPUT'&&e.target.type!=='range')return;
  if(e.key==='Escape'){
    if($('cfm').classList.contains('on')){$('cfmN').click();return}
    if($('qm').classList.contains('on')){$('qm').classList.remove('on');schedule();return}
    for(var i=PANELS.length-1;i>=0;i--)if($(PANELS[i]).classList.contains('on')&&PANELS[i]!=='setup'){closeScr(PANELS[i]);refreshTitle();return}
    if(inGame&&!$('title').classList.contains('on'))openSet();
    return;
  }
  if(anyOpen())return;
  if(e.key===' '||e.key==='Enter'||e.key==='ArrowRight'){
    if(document.activeElement&&(document.activeElement.classList.contains('ch')||document.activeElement.tagName==='BUTTON'))return;
    e.preventDefault();if(hidden){setHidden(false);return}if(inGame)adv()}
  if(e.key==='Control'&&inGame&&waiting==='say'){skip=true;adv()}
  if((e.key==='h'||e.key==='H')&&inGame)setHidden(!hidden);
  if((e.key==='a'||e.key==='A')&&inGame)$('mAuto').click();
  if((e.key==='l'||e.key==='L')&&inGame)$('mLog').click();
});
document.addEventListener('keyup',function(e){if(e.key==='Control'&&!$('mSkip').classList.contains('act'))skip=false});

applyLook();fit();
window.__dbg={V:function(){return V},cur:function(){return cur},S:S,L:L,settings:function(){return settings}};
})();
