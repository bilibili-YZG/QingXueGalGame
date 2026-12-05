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
function NP(id,e,side){_p({k:'np',id:id,e:e,side:side})}   // 同学立绘：id=player/playerx(主角)/ljy/yxk/lxt/ctr/zny/zmy/wym/zzy/lsr/tqz/wzw/zab/xjt/gmx/wyx/wmh/lyh/gp/hu/dean/zyj/lg/msh；side 'l'(默认,常一江在右) 或 'r'
function NPE(e){_p({k:'npe',e:e})}
function NPOFF(){_p({k:'npoff'})}
function SWP(id,on){_p({k:'swp',id:id,on:on===undefined?1:on})}   // 某位同学变性/变回：之后读 spr_<id>x_sch_<表情>
function FX(n){_p({k:'fx',n:n})}            // 画面特效 8 个：shake 震动 / flash 闪光 / bw 黑白(持久) / bwoff 关黑白 / bars 电影黑边(持久) / barsoff 关黑边 / fadeblack 黑场转场 / pulse 轻跳
function WX(w,t){_p({k:'wx',w:w,t:t})}      // 天气+时间：w=clear 晴朗/rain 下雨/snow 下雪/petals 花瓣/none 关掉；t=morning 清晨/noon 正午/sunset 黄昏/night 夜晚/keep 或省略=保持。换场景不重置，回标题/新开局才复位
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

/* —— 好感关卡：GATE(标签, 条件函数, 改道标签) ——
   剧情走到「标签」那一步时（无论是跳转过来还是顺序读到），若 条件(v) 为真，就改道到「改道标签」。
   用来做：好感不够就跳过亲昵剧情；好感为负就跳过一段正常剧情，直接走向坏结局。只在离开第一章之后生效。
   不新增剧情步骤，所以不影响旧存档。登记写在 js/story/90-affinity.js。
   —— 选项按好感分档跳转：{t:'…',f:…,l:'默认标签',lt:[[好感下限,'标签'],…]}，取好感≥下限的最后一档（按选择前的好感算），没有命中就走 l。 */
var GT=[];
function GATE(l,c,r){GT.push({l:l,c:c,r:r})}
var NEG_BAD=-4;   // 好感 ≤ 它：章节开头直接改道到坏结局（与 WORST_AFF 一致）
/* —— 好感语气（引擎层，不改剧本步骤）——
   第一章不受影响。离开第一章后：好感 < TONE_DIST 为「疏远」（不再害羞、语气偏平），< TONE_COLD 为「冷淡」（更冲更短、不叫“同桌”），
   ≤ TONE_SCOLD 为「开骂」（带火药味）。选了社团后门槛抬高。 */
var TONE_COLD=[3,14],TONE_DIST=[8,26],TONE_SCOLD=-6;
function toneTier(v){if(!v||!(v.late||v.club))return 0;var a=v.aff||0,s=v.club?1:0;return a<=TONE_SCOLD?3:a<TONE_COLD[s]?2:a<TONE_DIST[s]?1:0}

/* —— 主角性别（v.pg: 'm' 男 / 'f' 女）与「你 × 常一江」的四种组合 ——
   PG(男版,女版)        返回一个按主角性别取字的函数，可直接放进 N / P / C / X / 选项文字：N(PG('…','…'))
   AG(说话人,男版,女版)  同上，直接生成一句台词
   REL(v)               'mm' 你男×他男 / 'ff' 你女×{他}女（汽水变身后）/ 'mf' 你男×{他}女 / 'fm' 你女×他男
   PR({mm,ff,x})        按组合取字；mf / fm 可单独写，没写就用 x
   GG(标签,条件,改道)    性别关卡：与 GATE 相同，但第一章也生效。专属小场景放在 js/story/95-gender.js 末尾，
                         开头 SET 一个 v.gx_xxx 标记（防止重复进入），结尾 GO 回原标签。 */
function PG(m,f){return function(v){return v.pg==='f'?f:m}}
function AG(w,m,f){_p({k:'say',w:w,t:PG(m,f)})}
function REL(v){return (v.pg==='f'?'f':'m')+(v.sex==='g'?'f':'m')}
function PR(o){return function(v){var r=REL(v);return o[r]!==undefined?o[r]:o.x}}
function PAIRN(v){var r=REL(v);return r==='mm'?'兄弟俩':r==='ff'?'姐妹俩':'小情侣'}
function GG(l,c,r){GT.push({l:l,c:c,r:r,any:1})}
