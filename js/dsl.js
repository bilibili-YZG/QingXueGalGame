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
function CH(opts){_p({k:'choice',opts:opts})}
function END(id){_p({k:'end',id:id})}
function CAP(a,b){_p({k:'cap',a:a,b:b})}
function TS(){_p({k:'ts'})}                 // 变性演出
function UNTS(){_p({k:'unts'})}             // 变回演出
function ACH(id){_p({k:'ach',id:id})}
function FR(n){_p({k:'fr',n:n})}   // 加好友：v.fr 计数
function MG(t,h,n){_p({k:'mg',t:t,h:h,n:n})}   // 节奏小游戏：结果存 v.mg
function MSG(t,m){_p({k:'msg',t:t,m:m})}   // 手机聊天：点击逐条弹出        // 解锁成就

var A_HI=54,A_MID=34,B_MID=34,B_TRUE=50,SOY_MID=40,SOY_TOP=62,CAUGHT=9;

/* 好感分档：AT('C',[[0,'低档'],[20,'中档'],[40,'高档']]) 取好感≥门槛的最后一档；ATE 同理换表情 */
function _tier(a){return function(v){var r=a[0][1];for(var i=0;i<a.length;i++)if((v.aff||0)>=a[i][0])r=a[i][1];return r}}
function AT(w,a){_p({k:'say',w:w,t:_tier(a)})}
function ATE(a){_p({k:'cy',e:_tier(a)})}
