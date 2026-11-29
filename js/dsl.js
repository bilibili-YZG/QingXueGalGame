/* ---- 剧本 DSL ---- */
var S=[],L={};
function lab(n){L[n]=S.length}
function _p(o){S.push(o)}
function N(t){_p({k:'say',w:'',t:t})}
function P(t){_p({k:'say',w:'P',t:t})}
function C(t){_p({k:'say',w:'C',t:t})}
function X(w,t){_p({k:'say',w:w,t:t})}
function BG(n){_p({k:'bg',n:n})}
function MU(n){_p({k:'bgm',n:n})}
function CY(o,e){_p({k:'cy',o:o,e:e})}      // 显示/更换常一江立绘 (o: sch/rst)
function CYE(e){_p({k:'cy',e:e})}           // 只换表情
function OFF(){_p({k:'cyoff'})}
function NP(id,e,side){_p({k:'np',id:id,e:e,side:side})}   // 同学立绘：id=ljy/yxk/lxt/ctr/zny/zmy/wym/zzy/gp；side 'l'(默认,常一江在右) 或 'r'
function NPE(e){_p({k:'npe',e:e})}
function NPOFF(){_p({k:'npoff'})}
function SWP(id,on){_p({k:'swp',id:id,on:on===undefined?1:on})}   // 某位同学变性/变回：之后读 spr_<id>x_sch_<表情>
function FX(n){_p({k:'fx',n:n})}            // shake / flash / black
function SET(f){_p({k:'do',f:f})}
function GO(l){_p({k:'goto',l:l})}
function IF(f,l){_p({k:'if',f:f,l:l})}
function CH(opts,max){_p({k:'choice',opts:opts,max:max})}   // max：可选项多于 max 个时随机抽样（keep:true 必显）
function END(id){_p({k:'end',id:id})}
function CAP(a,b){_p({k:'cap',a:a,b:b})}
function TS(){_p({k:'ts'})}                 // 变性演出
function UNTS(){_p({k:'unts'})}             // 变回演出
function ACH(id){_p({k:'ach',id:id})}
function FR(n){_p({k:'fr',n:n})}   // 加好友：v.fr 计数
function MG(t,h,n){_p({k:'mg',t:t,h:h,n:n})}   // 节奏小游戏：结果存 v.mg
function PTS(){_p({k:'pts'})}               // 主角自己变性（翻转 v.pg）
function UNPTS(){_p({k:'unpts'})}           // 主角变回原性别
function MSG(t,m){_p({k:'msg',t:t,m:m})}   // 手机聊天：点击逐条弹出        // 解锁成就

var A_HI=54,A_MID=34,B_MID=34,B_TRUE=50,SOY_MID=40,SOY_TOP=62,CAUGHT=12;
/* 社团分流门槛：好感太低直接走冷淡结局；戏剧社、豆浆铺要真正走近了才开放 */
var COLD=14,DRAMA_GATE=28,SOY_GATE=34,SOY_GATE2=44;
/* —— 「裂痕」：每选一次伤人的选项 HURT() 会让 v.neg+1 ——
   裂痕 ≥ WORST_NEG1（选社团时）或 ≥ WORST_NEG2（社团线里）或好感跌破 WORST_AFF，都会走向最坏结局 e15；
   完美结局 e14 要求整局 v.neg==0，且好感近满、好友、默契、凌晨四点的秘密与雨天共伞都不能少。 */
var WORST_NEG1=5,WORST_NEG2=9,WORST_AFF=-4,PERF_AFF=62,PERF_FR=4,PERF_MG=10;
function HURT(v,n,c){v.aff-=n;v.neg=(v.neg||0)+1;if(c)v.chaos=(v.chaos||0)+c}
function PERF(v){return !(v.neg>0)&&v.aff>=PERF_AFF&&(v.fr||0)>=PERF_FR&&(v.mgt||0)>=PERF_MG&&v.stall==1&&v.rain==1}
function WORST(v,deep){return (v.neg||0)>=(deep?WORST_NEG2:WORST_NEG1)||v.aff<=WORST_AFF}

/* 好感分档：AT('C',[[0,'低档'],[20,'中档'],[40,'高档']]) 取好感≥门槛的最后一档；ATE 同理换表情 */
function _tier(a){return function(v){var r=a[0][1];for(var i=0;i<a.length;i++)if((v.aff||0)>=a[i][0])r=a[i][1];return r}}
function AT(w,a){_p({k:'say',w:w,t:_tier(a)})}
function ATE(a){_p({k:'cy',e:_tier(a)})}
