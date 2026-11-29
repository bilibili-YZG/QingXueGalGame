lab('ch2_start');
OFF();
BG('01_classroom_day');   /* 上一章结尾停在小镇夜里，换回教室 */
MU('Upbeat2');
CAP('第二章','转学第一周');
ACH('day1');
AT('',[[0,'你到教室的时候，{他}正趴在桌上补觉。你打了声招呼，{他}眼皮都没抬，只从鼻子里“嗯”了一声。'],[6,'你刚坐下，{他}就把脑袋从臂弯里抬了一点：“……早。”声音闷闷的，却有在回应你。'],[9,'你一进教室，{他}就抬头看了过来，还把你桌上歪掉的练习册扶正了：“……来这么晚。”']]);
N('日子一天天过去，你渐渐摸清了高二(4)班的节奏：王老师的早读、刘老师的数学、袁老师的听写、胡老师的枸杞茶，还有每天准时失踪的体委常一江。');
X('袁老师','Chang Yijiang, please read the next paragraph.');
CY('sch','sur');
N('常一江从桌面上缓缓抬起头，脸上印着课本的折痕。');
C('（小声）……第几段？');
N('你用笔尖悄悄点了点课本。他站起来，一口气流利地念完了整段。');
X('袁老师','Very good. 下次醒着念，会更好。');
NP('yxk','hap');
X('杨小焜','（小声）英语课代表认证：他的发音比我标准。就是睡姿不标准。');
CYE('nrm');
X('王老师','还有，常一江。作文要求八百字，你交了三百二十字，最后一句是"综上所述，豆浆很好喝"。');
C('……那是论点。');
X('王老师','论据呢？');
CYE('hap');
C('……都喝了。');
NP('zmy','nrm');
X('赵鸣远','（抱着作文本路过）报告老师，语文课代表愿意替他补论据！……就是我也补不出来。');
NPOFF();
OFF();
N('数学课上，刘老师在黑板上写下一道难题。两位数学课代表同时举手。');
NP('lxt','ann');
X('刘馨桐','陈天睿你个小豆丁，把手放下！这题我来！');
NP('ctr','ann','r');
X('陈天睿','我才不是豆丁！我只是……还没长高！');
X('刘老师','你们俩，一起上来。');
NPOFF();
OFF();
N('课间，两个陌生的头像同时弹了出来。');
NP('yxk','hap');
X('杨小焜','同学！我是研究会的杨小焜！加我，我每周给你发《神秘事件周报》！');
FR('杨小焜');
NP('ljy','hap','r');
X('李佳瑜','加我加我！班里谁和谁有情况，我第一时间推送！');
FR('李佳瑜');
NPOFF();
MSG('班级群 · 新成员',[['李佳瑜','欢迎新同学进群！'],['赵鸣远','我是语文课代表，作文可以找我（不包过）'],['张宁远','小卖部新品第一个告诉你'],['C','……别刷屏']]);
N('这周的午休，你想怎么度过？');
GO('hub_menu');
/* 每次午休回来：先回教室、清场，再给选项（避免停在上一个事件的背景和立绘上） */
lab('hub');
OFF();
BG('01_classroom_day');
MU('Upbeat2');
N(function(v){return v.hub<=1?'下午的课还没开始，教室里一半人在趴着，一半人在传纸条。你想了想，这个中午要怎么过。':v.hub==2?'又是一个午休。你一边收书包，一边在心里排了排今天的去处。':'午休的铃声又响了。这周只剩最后一个中午——怎么过，你得想好。'});
lab('hub_menu');
CH([
 {t:'去天台吹风',show:function(v){return !v.seen.roof},keep:true,f:function(v){v.seen.roof=1},l:'ev_roof'},
 {t:'去图书馆自习',show:function(v){return !v.seen.lib},f:function(v){v.seen.lib=1},l:'ev_lib'},
 {t:'去研究会参观（杨小焜的“神秘周报”）',show:function(v){return v.fr>=2&&!v.seen.club},f:function(v){v.seen.club=1},l:'ev_club'},
 {t:'去小卖部抢限定面包',show:function(v){return v.fr>=3&&!v.seen.shop},keep:true,f:function(v){v.seen.shop=1},l:'ev_shop'},
 {t:'去体育馆看篮球',show:function(v){return !v.seen.gym},f:function(v){v.seen.gym=1},l:'ev_gym'},
 {t:'上体育课（体委带操）',show:function(v){return !v.seen.pe},f:function(v){v.seen.pe=1},l:'x_pe'},
 {t:'帮他补语文作文',show:function(v){return v.fr>=1&&!v.seen.notes},f:function(v){v.seen.notes=1},l:'x_notes'},
 {t:'夜自习（他似乎有话想说）',show:function(v){return v.stall==1&&v.aff>=6&&!v.seen.night},f:function(v){v.seen.night=1},l:'x_night'},
 {t:'班级摊位抽签（校园祭预热）',show:function(v){return v.fr>=2&&!v.seen.cd},f:function(v){v.seen.cd=1},l:'x_cd'},
 {t:'走廊里被戏剧社的人拦住',show:function(v){return v.fr>=2&&!v.seen.wym},f:function(v){v.seen.wym=1},l:'x_wym'},
 /* —— 偶发变性：整局第二章最多 1 个（开局抽签 swCh2；tsw=0 时一个都没有）—— */
 {t:'校医室（常一江说头晕）',show:function(v){return v.tsw==1&&v.swCh2==='clinic'&&!v.seen.clinic&&v.sex!=='g'},f:function(v){v.seen.clinic=1;v.swhome='hub'},l:'x_clinic'},
 {t:'走廊的许愿喷泉（李佳瑜）',show:function(v){return v.tsw==1&&v.swCh2==='ljy'&&!v.seen.ljy},f:function(v){v.seen.ljy=1;v.swhome='hub'},l:'x_ljy'},
 {t:'研究会活动室的焦糖味（刘馨桐）',show:function(v){return v.tsw==1&&v.swCh2==='lxt'&&!v.seen.lxt},f:function(v){v.seen.lxt=1;v.swhome='hub'},l:'x_lxt'},
 {t:'戏剧社道具间（陈天睿）',show:function(v){return v.tsw==1&&v.swCh2==='ctr'&&!v.seen.ctr},f:function(v){v.seen.ctr=1;v.swhome='hub'},l:'x_ctr'}
],6);   /* 一次最多摆 6 个，一屏看得全；其余下次午休再出现 */

lab('ev_roof');
BG('04_school_rooftop');
MU('Healing1');
N('天台的风很大，云慢悠悠地从水塔上飘过。常一江躺在地上，脸上盖着一本数学练习册。');
CY('sch','nrm');
C('……你怎么找到这的。');
P('李佳瑜告诉我的。她说这是你的"睡觉基地"。');
C('班长迟早被我举报。');
N('你在{他}旁边坐下。沉默了一会儿，{他}忽然开口。');
CYE('shy');
C('你不好奇我为什么那么困吗。');
C('我爷爷开早点铺，凌晨四点要起来磨豆浆。我从小帮忙，习惯了。');
C('……别告诉别人。被人知道，会被当成卖惨的。');
SET(function(v){v.stall=1});
ACH('secret');
CH([
 {t:'「我不会说的。其实，很酷啊。」',f:function(v){v.aff+=3},l:'r1',lt:[[-99,'af_r1_lo'],[7,'r1'],[16,'af_r1_hi']]},
 {t:'「那你更应该请假休息吧？」',f:function(v){v.aff+=1},l:'r2'},
 {t:'「难怪你那么能睡。」',f:function(v){HURT(v,2);v.chaos+=0},l:'r3'},
 {t:'「卖惨？……你不用这样博同情。」',f:function(v){HURT(v,3);},l:'r_n'}
]);
lab('r1');
CYE('sur');
C('酷？……第一次有人这么说。');
CYE('shy');
C('谢了。以后你来铺子，给你打折。');
GO('r_end');
lab('r2');
CYE('irr');
C('请假了，谁帮爷爷磨豆子。');
CYE('nrm');
C('……不过，谢谢你替我着想。');
GO('r_end');
lab('r3');
CYE('dis');
C('……你这人，真是一点都不懂气氛。');
CYE('hap');
C('不过这样也好，不用被同情。');
GO('r_end');
lab('r_end');
OFF();
SET(function(v){v.hub++});
IF(function(v){return v.hub<3},'hub');
GO('rain');

lab('ev_lib');
BG('06_school_library');
MU('Playful1');
N('图书馆里安静得连翻书声都像在犯错。你抱着练习册找到靠窗的位置，发现常一江已经坐在那里。');
CY('sch','nrm');
N('{他}面前摊着一本《十万个为什么》，而且是倒着拿的。');
P('（……他在装用功。）');
C('嘘。我在研究"为什么人需要睡觉"。');
N('三分钟后，{他}的头像一只困倦的向日葵，一点一点地垂下去，最后"咚"地磕在了书上。');
X('管理员','那边那位同学，不要睡觉。');
CH([
 {t:'轻轻叫醒他',f:function(v){v.aff+=1},l:'b1'},
 {t:'用练习册挡住管理员的视线',f:function(v){v.aff+=3},l:'b2'},
 {t:'在他手背上画一只小乌龟',f:function(v){v.aff+=1;v.chaos+=1;v.turtle=1},l:'b3'},
 {t:'扬声：「老师！他又睡着了！」',f:function(v){HURT(v,3);v.chaos+=1;},l:'b_n'}
]);
lab('b1');
CYE('sur');
C('唔……我没睡，我在冥想。');
GO('b_end');
lab('b2');
N('你把练习册竖起来，当作屏障。管理员的目光一次次落空。');
CYE('shy');
C('……你什么时候醒的？');
N('其实{他}早醒了，只是装睡，因为你挡得太认真，不好意思打断。');
GO('b_end');
lab('b3');
ACH('turtle');
N('你画了一只表情严肃的小乌龟。{他}醒来后盯着手背看了很久。');
CYE('irr');
C('……谁干的。');
CYE('dis');
C('算了，画得还行。留着吧。');
GO('b_end');
lab('b_end');
OFF();
SET(function(v){v.hub++});
IF(function(v){return v.hub<3},'hub');
GO('rain');

lab('ev_gym');
BG('05_gymnasium');
MU('Upbeat4');
N('体育馆里传来篮球砸地的闷响。常一江独自在场边练投篮，一球不进，两球不进。');
CY('sch','irr');
C('……手感今天不对。');
X('篮球队长','一江！下周友谊赛，你再这么投，替补席都要坐不下你了！');
CYE('dis');
C('……知道了，你先去热身。');
P('要不要我陪你来一场一对一？');
CYE('hap');
C('你？行啊。输了替我值三天日。');
MG('一对一投篮','在粉色区域按下“点击”出手，越准越好！',5);
IF(function(v){return v.mg>=4},'gy_win');
CYE('irr');
C('……手感今天确实不对。你赢了一半，别得意。');
GO('gy_cont');
lab('gy_win');
CYE('sur');
C('……你赢了？？再来！再来一局！');
SET(function(v){v.gyWin=1});
lab('gy_cont');
CH([
 {t:'放点水，让他赢',f:function(v){HURT(v,2)},l:'m1'},
 {t:'认真打，全力以赴',f:function(v){v.aff+=3},l:'m2'},
 {t:'用奇怪的投篮姿势出奇制胜',f:function(v){v.aff+=1;v.chaos+=1},l:'m3'},
 {t:'输了就摔球：「不打了，没意思。」',f:function(v){HURT(v,3);},l:'m_n'}
]);
lab('m1');
CYE('ann');
C('……你是不是放水了。');
C('别放水。我最讨厌被让着。');
CYE('nrm');
C('……再来一次。这次认真点。');
GO('m_end');
lab('m2');
CYE('hap');
C('哈！这才对。');
C('你比看起来强，下次我不会输。');
GO('m_end');
lab('m3');
ACH('trick');
N('你一个原地转圈、背对篮筐的投篮，球居然进了。');
CYE('sur');
C('……？？？这什么邪教投篮。');
CYE('hap');
C('这也行？再来一次，我要研究。');
GO('m_end');
lab('m_end');
OFF();
SET(function(v){v.hub++});
IF(function(v){return v.hub<3},'hub');
GO('rain');

lab('ev_club');
OFF();
BG('09_club_room');
MU('Mysterious1');
N('手机震了一下——杨小焜发来《神秘事件周报》第一期：“本周特别企划：参观研究会活动室！茶水免费，桂花汽水……非卖品。”');
N('你鬼使神差地回了一个“去”。活动室的窗帘拉得严严实实，桌上摆着水晶球、罗盘，和一只塑料招财猫。');
NP('yxk','hap');
X('杨小焜','欢迎参观！我是研究会唯一的正式会员杨小焜。另一位会员……是挂名的。');
NP('lxt','ann','r');
X('刘馨桐','杨小焜你站直点！……新同学，你相信这个世界上有无法用科学解释的东西吗？');
X('刘馨桐','桌上那瓶冒泡的先别碰，那是我的第七号试验品，还没完成。');
CY('sch','nrm');
C('……我只是挂名的。');
X('刘馨桐','挂名也是会员！你个懒猪！');
N('馨桐把一张入会申请表塞进你手里，上面已经替你填好了名字。你心虚地把它折好，放进书包最里层。');
SET(function(v){v.clubVisit=1});
NPOFF();
OFF();
SET(function(v){v.hub++});
IF(function(v){return v.hub<3},'hub');
GO('rain');
lab('ev_shop');
OFF();
BG('03_school_corridor');
MU('Playful1');
N('课间的小卖部排起了长队。张宁远站在最前面，像一位无冕之王。');
NP('zny','hap');
X('张宁远','同学！今日限定：桂花面包，仅剩一个！');
CY('sch','sur');
C('……（盯着面包，眼睛发光）');
N('你和常一江同时伸出了手。');
MG('抢限定面包','在粉色区域点击，抢在他前面！',4);
IF(function(v){return v.mg>=3},'sh_win');
CYE('irr');
C('……手慢了。下次，我请你喝豆浆赔罪。');
SET(function(v){v.aff+=1});
GO('sh_end');
lab('sh_win');
CYE('sur');
C('……你赢了？！好吧，面包归你。但我记着。');
SET(function(v){v.aff+=2;v.shopWin=1});
lab('sh_end');
FR('张宁远');
NPOFF();
OFF();
SET(function(v){v.hub++});
IF(function(v){return v.hub<3},'hub');
GO('rain');
lab('rain');
BG('03_school_corridor');
MU('Melancholy1');
CAP('第二章','雨天的走廊');
N('周四放学，天色忽然暗了下来。雨点先是稀稀疏疏，然后哗啦啦地砸向地面。');
CY('sch','nrm');
C('……没带伞。');
N('{他}站在走廊尽头，望着雨幕发呆。你书包里，恰好有一把折叠伞。');
CH([
 {t:'「一起走吧，我伞够大。」',f:function(v){v.aff+=3;v.rain=1},l:'ra1',lt:[[-99,'af_ra1_lo'],[8,'ra1'],[20,'af_ra1_hi']]},
 {t:'把伞塞给他，自己冲进雨里',f:function(v){v.aff+=3;v.rain=1},l:'ra2'},
 {t:'假装没看见，自己走了',f:function(v){HURT(v,3)},l:'ra3'}
]);
lab('ra1');
ACH('umbrella');
CYE('sur');
C('……你不介意？');
N('一把伞，两个人，肩膀有一点点碰在一起。雨声盖过了没说出口的话。');
CYE('shy');
C('谢谢。');
GO('ra_end');
lab('ra2');
ACH('umbrella');
CYE('irr');
C('喂！你疯了吗！回来！');
N('{他}追上来，硬是把伞举到了你头上。');
C('要淋一起淋。笨蛋。');
CYE('shy');
C('……伞往你那边偏一点。');
GO('ra_end');
lab('ra3');
N('你走进雨里，回头时，{他}还站在原地。雨声很大，听不清{他}说了什么。');
GO('ra_end');
lab('ra_end');
OFF();
IF(function(v){return v.rain!=1},'rain_msg_alone');
MSG('班级群 · 高二(4)班',[
 ['李佳瑜','【速报】今天走廊有雨天限定名场面！'],
 ['赵鸣远','我作证，走廊里的气氛比雨还潮湿'],
 ['张宁远','小卖部今天雨伞卖断货了'],
 ['闻一鸣','这是我见过最有舞台感的雨天'],
 ['C','……谁拉的群'],
 ['李佳瑜','我！新同学也在群里哦～']
]);
GO('rain_msg_end');
lab('rain_msg_alone');
BG('ct_bedroom');
N('那天晚上，你坐在书桌前，耳朵里还回响着雨声。班级群里很安静，只有一条消息，孤零零地弹了出来。');
MSG('班级群 · 高二(4)班',[
 ['张宁远','小卖部今天雨伞卖断货了'],
 ['李佳瑜','有人看见常一江淋着雨走的，没打伞'],
 ['赵鸣远','明天他不会感冒吧'],
 ['C','……谁拉的群'],
 ['C','我没事。别问。']
]);
lab('rain_msg_end');

