/* ===== 好感差异：关卡（跳过亲昵剧情 / 负好感走向坏结局）与按好感分档的选项分支 =====
   本文件必须最后加载：新增的剧情步骤全部排在末尾，不会挪动旧步骤的序号，旧存档照常可用。
   规则见 js/dsl.js 里的 GATE / lt 说明；toneTier 的语气门槛在同一个文件顶部的 TONE_*。 */

/* —— 一、好感太低：跳过亲昵剧情（门槛都比“能进这一幕”的常规好感略低，正常打法不会被卡）—— */
GATE('w_park',      function(v){return v.aff<18},'af_park_no');
GATE('wk_night',    function(v){return v.aff<4}, 'af_night_no');
GATE('af_a_night',  function(v){return v.aff<28},'af_a_night_no');
GATE('af_a_bench',  function(v){return v.aff<24},'af_a_bench_no');
GATE('an_talk',     function(v){return v.aff<30},'af_a_steps_no');
GATE('af_a_toast',  function(v){return v.aff<30},'af_a_toast_no');
GATE('af_c_station',function(v){return v.aff<36},'af_c_station_no');
GATE('af_c_storm',  function(v){return v.aff<40},'af_c_storm_no');
GATE('af_c_sea',    function(v){return v.aff<46},'af_c_sea_no');

/* —— 二、好感为负：跳过一段正常剧情，直接走向坏结局 —— */
GATE('fr_inv', function(v){return v.aff<=-6},'af_neg_fr');           // 周五值日：他拒绝再和你站在一起 → 换座通知（e15）
GATE('wk_hub', function(v){return v.aff<=-3},'af_neg_wk');           // 周末小镇：他根本没来，整段跳过
['af_neg_a6','af_neg_a8','af_neg_b6','af_neg_b8','af_neg_c6','af_neg_c9'].forEach(function(l){
  GATE(l,function(v){return v.aff<=NEG_BAD},'af_worst')});            // 社团线各章节开头：好感跌破线 → 直接换座通知（e15）

/* —— 三、跳过亲昵剧情时的替代短场景 —— */
lab('af_park_no');
OFF();
N('走到公园门口，{他}停下了脚步。');
CY('rst','irr');
C('公园没意思。你自己逛吧，我回铺子了。');
OFF();
N('{他}转身走了，没有回头。你一个人站在门口，看了一会儿湖面。');
GO('wp_end');

lab('af_night_no');
N('回到家，天已经黑透了。你把手机放在枕边，屏幕一直没有亮起来。');
N('也没有人问一句“到家了吗”。');
GO('wm_end');

lab('af_a_night_no');
CY('rst','irr');
N('夜深了，排练室里只剩你们两个人。{他}缩在角落，抱着台本，背对着你。');
C('……你还不走？我想一个人练。');
OFF();
N('你站了一会儿，还是拎起书包出了门。身后，念台词的声音等你走远了，才重新响起来。');
GO('ar_end_2');

lab('af_a_bench_no');
CY('rst','irr');
N('{他}把台本往膝盖上一摊，没有抬头。');
C('阳台那场，我自己想办法。你别站在那儿看。');
N('夕阳落在湖面上，你们之间隔着半张长椅的距离。谁也没有再开口。');
GO('pk_end');

lab('af_a_steps_no');
CY('rst','irr');
N('台阶上，{他}把包子往旁边一放，没有分给你的意思。');
C('吃完你就回去。我没什么好说的。');
N('夜风有点凉。你坐了一会儿，还是起身走了。');
GO('an_end');

lab('af_a_toast_no');
CY('rst','irr');
N('杯子碰来碰去，{他}却只是端着自己那杯，退到了人群外面。');
C('……我先回去卸妆。你们玩。');
N('热闹是别人的。你捏着杯子，不知道该敬谁。');
GO('pa_end');

lab('af_c_station_no');
CY('rst','irr');
N('站台上，{他}把话咽了回去，只是看着远处的铁轨。');
C('没什么。……当我没说。');
N('列车进站，又开走了。那句没说完的话，大概不会再有机会说了。');
GO('cw_end');

lab('af_c_storm_no');
CY('rst','irr');
N('风雨拍打着窗。{他}抱着毛巾坐在炉子另一边，离你很远。');
C('我没事。爷爷在，不用你管。');
N('炉火噼啪响。你们谁也没有再说话，直到雨小了。');
GO('tw_end');

lab('af_c_sea_no');
CY('rst','irr');
N('浪花漫过脚踝。{他}站在你旁边半步远的地方，一直看着海。');
C('……我想自己想。你别问。');
N('你没有再问。海风把两个人之间的沉默，吹得很长。');
GO('cb_end');

/* —— 四、好感为负时的替代剧情 —— */
lab('af_neg_fr');
OFF();
BG('01_classroom_day');
CY('sch','dis');
N('周五的值日表上，你们的名字挨在一起。放学铃一响，{他}已经把书包背上了肩。');
C('值日你自己做。……我不想再跟你站在同一块黑板前面。');
OFF();
N('后排的李佳瑜缩了缩脖子，什么也没敢问。');
N('你一个人擦完了黑板。粉笔灰落在空着的座位上，那是他的座位。');
GO('worst_run');

lab('af_neg_wk');
OFF();
BG('ct_street');
N('周六早上，你在小镇路口站了很久。约好的时间过了，{他}没有来。');
N('手机里没有任何消息。上一次{他}主动回你，已经是很久以前的事了。');
N('你一个人逛到面包房门口、咖啡馆门口，什么也没有买。回家的路上，路灯一盏一盏亮起来。');
GO('wk_skip');

lab('af_worst');
OFF();
BG('01_classroom_day');
CY('sch','dis');
N('{他}今天一进教室，就把椅子往窗边拖了半米。你没有问为什么。');
GO('worst_run');

/* —— 五、同一个选项，好感不同，结果不同（lt 分档）—— */
/* 「我不会说的。其实，很酷啊。」 */
lab('af_r1_lo');
CYE('irr');
C('……少来。你是在可怜我吗？');
N('{他}把脸转向窗外。这件事，{他}大概不想再提第二遍。');
SET(function(v){v.aff-=4});
GO('r_end');
lab('af_r1_hi');
CYE('sur');
C('……你是第一个这么说的人。');
CYE('shy');
C('那我告诉你一个更丢人的：我其实怕打雷。别笑。');
N('{他}说完，立刻把脸埋进了胳膊里。');
SET(function(v){v.aff+=1});
GO('r_end');

/* 「一起走吧，我伞够大。」 */
lab('af_ra1_lo');
CYE('irr');
C('不用。我自己有办法。');
N('{他}把书包顶在头上，头也不回地冲进了雨里。你撑着伞站在走廊上，伞下空荡荡的。');
SET(function(v){v.rain=0;v.aff-=4});
GO('ra_end');
lab('af_ra1_hi');
ACH('umbrella');
CYE('sur');
C('……你不介意？');
N('一把伞，两个人。{他}不动声色地把伞往你这边推了一点——最后两个人的肩膀，都湿了一半。');
CYE('shy');
C('谢谢。……下次我带伞。');
SET(function(v){v.aff+=1});
GO('ra_end');

/* 「以后我陪你去看海。」 */
lab('af_wp1_lo');
CYE('irr');
C('……说得轻巧。');
N('{他}把目光移开了，没有接这句话。');
SET(function(v){v.sea=0;v.aff-=6});
GO('wp_end');
lab('af_wp1_hi');
CYE('shy');
C('……说话要算话。我会记着，每一个字。');
N('{他}别过脸，耳尖红了，嘴上却还在逞强：“别、别说得好像很认真。”');
SET(function(v){v.aff+=1});
GO('wp_end');

/* 戏剧社：「很适合你」之后的碰撞、夜排、长椅、台阶、干杯 */
lab('af_ac1_lo');
CYE('irr');
C('松手。我自己能站稳。');
N('{他}推开你的手，转身就走，脚步比平时快了一倍。');
SET(function(v){v.aff-=4});
GO('ac_end');
lab('af_ar12_hi');
CYE('shy');
C('……你念“罗密欧”，我念“朱丽叶”。');
N('念到阳台那一句，{他}停了一下。');
C('台本上没有这一行。……可我想，对你说一次。');
SET(function(v){v.aff+=1});
GO('ar_end_2');
lab('af_pk2_hi');
N('你念得很轻，轻得只有风能听见。{他}闭着眼睛，把你的声音一个字一个字地收了进去。');
CYE('shy');
C('再念一遍。……就一遍。');
SET(function(v){v.aff+=1});
GO('pk_end');
lab('af_an1_hi');
CYE('shy');
C('……你这个人。');
N('{他}把包子的包装纸折了一下，又折了一下。');
C('有你在，我好像，没那么怕了。');
SET(function(v){v.aff+=1});
GO('an_end');

/* 研究会：「别怕，我在」「不管结果怎样，我都在」 */
lab('af_fl1_lo');
CYE('irr');
C('别碰我。……我不需要你可怜。');
N('{他}甩开了你的手，往后退了半步。');
SET(function(v){v.aff-=4});
GO('fl_end');
lab('af_pb1_lo');
C('……你说得倒是容易。');
N('{他}没有看你，把视线落在刘馨桐的笔记本上。');
SET(function(v){v.aff-=4});
GO('pb_end');

/* 豆浆铺：「你是你」「握住手」「我喜欢你」 */
lab('af_cw1_hi');
CYE('sur');
C('……你怎么每次都，说得这么直白。');
CYE('shy');
C('可是我，一点也不想让你改。');
SET(function(v){v.aff+=1});
GO('cw_end');
lab('af_tw1_hi');
CYE('shy');
C('……不抖了。你的手，比炉子还暖。');
N('{他}没有把手抽走。炉火和雨声一起，把这个夜晚拉得很长。');
C('今晚别走。……我是说，等雨停。');
SET(function(v){v.aff+=1});
GO('tw_end');
lab('af_cb1_hi');
CYE('sur');
C('……你、你这个人，怎么在海边说这种话。');
CYE('shy');
C('我也是。……从很早以前就是。');
SET(function(v){v.aff+=1});
GO('cb_end');
