# 学院路物语 · 项目结构

```
index.html              只有页面骨架，按顺序引入下面的脚本
css/style.css           全部样式（含手机适配 .mob）
js/config.js            资源配置（ASSETS 占位，单文件打包时注入）
js/dsl.js               剧本指令：N/C/P/X/CH/IF/GO/MG/MSG/FR/TS/END…
js/data/endings.js      结局表、数值门槛
js/story/               剧本，按文件名顺序拼接成一条时间线
  10-ch1.js / 12-ch1-dusk.js  第一章：转学第一天、黄昏樱花道
  14-ch2-week.js          第二章：午休枢纽、早期变性入口、雨天
  15-ch2-friday.js        周五值日：好感+好友决定是否去豆浆铺
  20-ch3-weekend.js       周末小镇（校外）
  30-club-select.js       社团三选一（戏剧社 / 研究会 / 豆浆铺）
  40-route-a-drama.js     A 线：戏剧社
  50-route-b-occult.js    B 线：研究会（性转 + 仪式）
  60-route-c-soybar.js    C 线：常家豆浆铺（性转）
  70-endings.js           全部结局 e1~e12
js/engine.js            引擎：渲染、存档、音频、小游戏、手机聊天、手帐
assets/bg|sprites|cg    背景 / 立绘 / CG（文件名即 BG('名字') 里的名字）
audio/                  BGM（72kbps mp3，后台预载）
tools/check-story.js    node tools/check-story.js  检查所有跳转标签
tools/build-single.py   打成单文件 dist/index.html
```

## 常用操作
- **新增章节**：在 `js/story/` 新建 `45-xxx.js`，文件名数字决定顺序，并在 `index.html` 里加一行 `<script src>`；用 `lab()` 做入口，结尾 `GO()` 或 `END()`。
- **新增结局**：在 `js/data/endings.js` 登记，在 `70-endings.js` 写剧情，`engine.js` 的 `END_BGM` 里配 BGM。
- **换 CG**：把图放进 `assets/cg/`，剧本里 `BG('cg_xxx')`，例如 `cg_sunrise.webp`（四张 CG 均已是正式图，替换时同名覆盖）。
- **改完先跑** `node tools/check-story.js`，缺标签会直接报出来。
- 修改剧本后记得把 `SAVE_VER` 加一（在 `js/engine.js`），旧存档会自动作废。

## 同学立绘（左右同屏）
- 剧本指令：`NP('ljy','hap')` 显示同学（常一江在右）；`NP('lxt','ann','r')` 同学站右、常一江在左；`NPE(表情)` 换表情；`NPOFF()` 撤下；`SWP('ljy')` 该同学变性，之后读 `spr_<id>x_sch_*`。
- id：ljy 李佳瑜 / yxk 杨小焜 / lxt 刘馨桐 / ctr 陈天睿 / zny 张宁远 / zmy 赵鸣远 / wym 闻一鸣 / zzy 赵子一 / gp 常爷爷。
- 文件放 `assets/sprites/spr_<id>_sch_<nrm|hap|ann>.webp`，缺图自动回退到 nrm/hap，都缺则不显示。
- CG 缺图（如 cg_gate）会自动用相近背景顶替。

## 新增章节文件
- `13-ch2-extra.js`：第二章 4 个新午休事件（体育课、作文补论据、夜自习热豆花、闻一鸣拦路），受好友数、好感、前置事件控制。
- `41-route-a-extra.js` 戏剧社「幕后」/ `51-route-b-extra.js` 研究会「周报特刊」/ `61-route-c-extra.js` 豆浆铺「旧相册」：经 `A_extra` / `B_extra` / `C_extra` 跳入，结尾跳回主线。
- 检查：`node tools/check-story.js`

## 好感度分档 / 音效（第二轮更新）
- 好感度整体按新刻度：A_HI=54、A_MID=34、B_MID=34、B_TRUE=50、SOY_MID=40、SOY_TOP=62（见 `js/dsl.js`）；HUD 等级与 `AFF_MAX=72` 同步重标。
- `AT(说话人,[[门槛,台词],…])` 按好感度取台词；`ATE([[门槛,表情],…])` 按好感度换表情。已用于第二章开头、周五值日、周末夜聊、社团选择、各线结局前。
- 周末好友≥3 时可多去一个地点（否则隐藏结局 e12 不可达）。
- 音效为 WebAudio 合成，不需素材：翻页、选项、好感升降、混乱度、震屏/闪光、变身、好友、小游戏命中、CG 铃声、成就、结局；音量与静音跟随主音量。
- 存档版本 17。

## 性转与反串（第三轮）
- `13b-ch2-swap.js`：第二章午休新增 6 个事件——校医室药物性转（常一江，可当场还原）、张宁远/李佳瑜/刘馨桐/陈天睿各自的性转小故事（`SWP`，有随机“没变回来”分支，周末自动恢复）、女仆咖啡厅（纯男娘，不性转）。
- `V.cd='mad'|'jul'`：男娘状态，立绘读 `spr_cyjb_<mad|jul>_<表情>.webp`，代词仍是“他”。缺图自动回退普通立绘。
- 戏剧社线不会碰到性转（非汽水变身会在 A_start 自动还原）；研究会/豆浆铺线保留原有性转剧情；全员性转日结局保留。

## 第四轮更新
- 好感度门槛按新刻度重标（周五邀请 16/14、社团戏剧社 16、豆浆铺 26、周末夜聊 20、幕后豆浆 40、夜聊 48、送站 30），引擎里好感封顶 AFF_MAX。
- 朱丽叶：男生版从彩排试穿到台词接力、幕后更衣镜、校园祭阳台戏都读 `spr_cyjb_jul_*`；女生（汽水变身）版为合身长裙。
- 女仆咖啡厅：换咖啡馆背景；顶替分支加闻一鸣反应；选社团时有后续呼应（`maidDay`）。
