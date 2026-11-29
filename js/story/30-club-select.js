/* ===== 第四章：社团 ===== */
BG('01_classroom_day');
MU('Upbeat2');
CAP('第四章','社团选择');
X('胡老师','社团报名明天截止。没有报名的同学，我会"替你们安排"。');
X('李佳瑜','胡老师上次替人安排，把一个人安排进了合唱团，那人五音不全。');
CY('sch','nrm');
C('我选好了：研究会，挂名。');
C('你呢？陈天睿的戏剧社要排《罗密欧与朱丽叶》，据说是"性别反串版"。');
C('研究会呢，社长是刘馨桐，咱们班的数学课代表。她热情是真热情，骂人也是真骂人。');
C('还有第三条路：不加社团，周末来铺子帮工。胡老师说，这个可以算“社会实践”。');
IF(function(v){return v.dramaPeek==1||v.wymTalk==1},'cs_dr');
GO('cs_go');
lab('cs_dr');
NP('wym','nrm');
X('闻一鸣','（远远举着手机）一江，罗密欧的位置我给你留着。');
NPOFF();
lab('cs_go');
IF(function(v){return v.maidDay==1},'cs_md');
GO('cs_md_end');
lab('cs_md');
NP('wym','nrm','r');
X('闻一鸣','（晃了晃手机）女仆咖啡厅的限定合照，销量第一。常一江，戏剧社给你开分成。');
CYE('ann');
C('……我要把你的相册格式化。');
NPOFF();
lab('cs_md_end');
IF(function(v){return v.essayShow==1||v.snack==1},'cs_so');
GO('cs_go2');
lab('cs_so');
CYE('shy');
C('……铺子最近缺人手。（小声）你要是不嫌弃的话。');
lab('cs_go2');
ATE([[0,'nrm'],[20,'hap'],[34,'shy']]);
AT('C',[[0,'……社团嘛，你自己决定。我又不会管你。'],[20,'你选什么，我……多少会有点在意。别误会，只是好奇。'],[34,'不管你选哪边，我都会去看你。……这句话你可以当没听见。']]);
N('一边是排练厅里的聚光灯，一边是挂着"闲人免进"牌子的神秘社团教室。');
CH([
 {t:'去戏剧社（校园祭，反串话剧）',show:function(v){return v.aff>=16||v.dramaPeek==1},f:function(v){v.club='drama'},l:'club_drama'},
 {t:'去超自然现象研究会（听说社长很奇怪……）',f:function(v){v.club='occult'},l:'club_occult'},
 {t:'都不加，去常家豆浆铺帮工（校外线）',show:function(v){return v.stallVisit==1||v.aff>=26},f:function(v){v.club='soy'},l:'club_soy'}
]);
lab('club_drama');
GO('A_start');
lab('club_occult');
GO('B_start');
lab('club_soy');
GO('C_start');
