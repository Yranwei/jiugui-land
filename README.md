# JiuGui Land

一个「点一下，她就从屏幕某一边冲出来、横穿过去再从另一边溜掉」的互动小站；跑到一半按住她的头还能摸头。纯 HTML / CSS / JS，零依赖、零构建，直接丢到 GitHub Pages 就能跑。

---

## 一、目录结构

```
my-corner/
├── index.html            # 页面结构（改标题、文案在这）
├── assets/
│   ├── css/style.css     # 样式（配色在文件顶部 :root 变量）
│   ├── js/main.js         # 交互逻辑（跑动、摸头、音乐；速度等参数在顶部 CONFIG / RUN_SPEED）
│   ├── img/
│   │   ├── character.png  # 跑道上的角色（已裁到内容边界）
│   │   ├── achievement.png # 按钮左边的干杯像素小图标（抠掉深蓝底、72×72）
│   │   ├── recorder.png   # 左下角「音乐」按钮的录音机小图标（72×72）
│   │   ├── glove.png      # 摸头那只手套（单张静态图，476×508，透明底）
│   │   ├── glass-a.png    # 柜台左边那只玻璃杯（点它弹出「重调 / 干杯」）
│   │   ├── cup-anim.webp  # 干杯后站起来那一整套（53 帧，12 列 × 5 行，见第三节之二）
│   │   ├── cup-pet-14.webp # 站着被摸到：愣住（6 帧动图，单格 511×360）
│   │   ├── cup-pet-15.webp # 站着被摸到：闭眼笑（6 帧动图，单格 511×360）
│   │   ├── glass.png      # 柜台上那只玻璃杯的另一种画（和 glass-a.png 两态切换）
│   │   ├── snap-hand.png / snap-hand-strip.png # 事件过场打响指的手套（单图 / 横条序列）
│   │   ├── runner-xmas.gif # 圣诞曲响起时跑道上的圣诞角色（4 帧循环）
│   │   ├── runner-xmas.png # 圣诞事件里放大出现的那只
│   │   ├── xmas-cap.png   # 圣诞曲时扣在小恶魔头上的帽子
│   │   ├── dock-usagi.webp  # 手机端左下折叠按钮上的兔子（173×168，透明底）
│   │   ├── corner-a.png   # 右下角平时的小恶魔（21 帧拼一行，和 corner-b 随机轮播）
│   │   ├── corner-c07.png  # 「干杯之歌」响起时才换上来的 24 帧（每帧 384×345，透明底）
│   │   ├── corner-b.png   # 同一套的另一张
│   │   ├── corner-c.png   # 被摸头时换的托腮姿态
│   │   ├── corner-a-body.png
│   │   ├── corner-b-body.png
│   │   ├── corner-c-body.png
│   │   └── spirits/        # 开屏那七团魂火（spirit-1~7.webp，各 460×460 透明底，共约 107KB）
│   └── audio/
│       ├── common.mp3     # 普通出货音效（可重叠）
│       ├── special.mp3    # 炫彩专属音效（独占，放完才恢复）
│       ├── guest.mp3      # 特邀嘉宾的专属音效
│       ├── snap.mp3       # 打响指的过场音（和手套动画对齐）
│       ├── cord.mp3       # 拉绳换主题那声「嘎哒」
│       ├── voice/         # 人声都放这里
│       │   ├── DL_HuiLai.mp3  # 打开网页时的那句招呼（自动播放被拦就等第一次点按补播）
│       │   ├── ps1~5.mp3  # 右下角被摸头时随机说的一句（说完冷 3 秒）
│       │   ├── ganbei1~5.mp3 # 点「干杯」一举杯就喊一声（随机一条）
│       │   ├── yinjiu1~4.mp3 # 进喝酒那一段过 1 秒再喊一声（随机一条）
│       │   ├── ps6_1~8_2.mp3 # 空闲自语：三组两句话，没人理她时随机抽一组连着说完
│       │   ├── xuanze.mp3 # 拉开「事件」面板时那一声（5 秒冷却）
│       │   └── hao1~4.mp3 # 选定事件后随机一句「好」
│       └── bgm/           # 9 首背景音乐（前 7 首是 75 秒 / 单声道 / 22.05kHz / 96kbps，各约 0.88MB；
│                          #  08-friends-wine.mp3 与 09-christmas.mp3 是完整的歌，
│                          #  立体声 44.1kHz / 96kbps，分别约 2.2MB 和 1.0MB，只在轮到它时才下载）
├── README.md
├── notice.txt            # 公告（右上角「公告」按钮读它，改公告只改这个 txt，不用动代码）
├── download/
│   └── jiugui-land.zip   # 右上角 create 按钮下载的纯代码包（只有代码 + 使用说明，不含素材）
└── .nojekyll             # 告诉 GitHub Pages 别走 Jekyll 处理
```

## 一·二、开屏：七团魂火依次亮起，然后「烧穿黑纸」进站

打开页面先是一整张黑纸，七团魂火（`assets/img/spirits/spirit-1~7.webp`，红黄绿青蓝紫橙七个颜色）**从左到右一团一团点着**。全亮之后**停在这儿等你点**（底下浮出一行「轻点，烧掉这张纸」）——你点哪儿，就从哪儿起一条**不规则**的火线往四周啃，把黑纸烧掉，烧空的地方直接透出后面的站，所以进站是「自己点火烧穿纸进来的」。边缘白热→橙红→焦黑，还会飘火星子。**七团亮起的那一下是安静的**：没有火星、没有半透明火舌、没有白色过曝和光晕，也没有逐团递进的「噗」声——早先把这些都试过，最后全删了，点亮只靠透明度一点点抬起来。不想点也行：**全亮之后放着不管 8 秒**（加上亮起那 3 秒，从打开页面算大约 11 秒），它会自己从屏幕底下正中烧起来，不会把人卡在黑屏上。

三个阶段点一下分别是三种意思：**亮着的时候点 = 立刻烧**、**等点击的时候点 = 烧**、**烧的过程中点 = 直接跳过进站**，按任意键 / 滚一下同理。

**点火声是现场合成的，不加载任何音频文件**：点下去那一下「呼——」——白噪声过一道低通，1900Hz 先 0.55 秒扫到 300Hz、再 1.25 秒沉到 120Hz（越往后越闷）；音量峰值只要 **0.26**，0.45 秒先落到 0.085，再用一条长斜坡在 1.4 秒淡干净，源在 1.45 秒停。接着垫一层带通噪声当火苗底噪，跟着烧穿时长一起淡掉，中间随机撒 7 粒高频短脉冲当噼啪。整个开屏不多一个 mp3，省体积也避开音源版权。浏览器规矩得注意：**没有用户手势时**（8 秒兜底自己烧那次）AudioContext 起不来，这时静音跳过，不报错也不卡。

为什么这么拆：烧穿是**逐像素**的（把纸那边像素的 alpha 打成 0），CSS 的 `mask` 只能画出圆/椭圆的边，做不出被火啃过的那种毛边，所以必须有 canvas。但**七团魂火不能画进这张 canvas**——原因见下面「四个坑」里 file:// 那条。于是分工是：canvas（z-index 9998）只画黑纸 / 火线 / 灰烬 / 火星；七团是 7 个 DOM `<img>`，装在 `.intro-spirits`（z-index 9999）里压在它上面。`main.js` 的 `initIntro()`：

1. **亮起**：canvas 只刷一层纯黑；七团由 `pose()` 每帧写 `opacity` / `filter: brightness()` / `transform: scale()`——没点着是「暗剪影」（亮度 0.4、透明度 0.16），点着时 `easeOutCubic` 抬到满亮，那一瞬**从 0.84 弹到 1**（`easeOutBack`），就像「噗」地燃起来。**全程不加白光**：早先版本在点着瞬间叠过一层 `lighter` 过曝 + 一圈 `shadowBlur` 光晕，黑底上糊成了灰白方块，已经删掉了，现在点亮只靠透明度和一点点缩放。顺序就是数组顺序（桌面一排七个；**手机上挤成一条太小，自动改成上 4 下 3 两行**，还是从左到右点）。
2. **烧穿**：燃烧前把这一帧纸 `getImageData` 存下来，再预计算一张「每个像素离火种多远 + 一圈值噪声」（`hash2`/`vnoise`，低频大起伏 + 高频碎边），烧的时候每帧只做减法：`d = 阈值 - 半径`。`d ≤ -34` 的像素 alpha 归 0（透了）、`-34 ~ -8` 留一圈半透灰烬、`-8 ~ 9` 是火线本体（内侧白热、外侧橙红）、`9 ~ 40` 是还没烧到但已经烤焦发黑的一圈，再往外保持原样。半径带 `sin` 抖动，火线自己会闪。火线扫过哪团，`burnSpirits()` 就把那团 `<img>` **硬切**掉（提前 40px，正好是焦黑带的宽度）——不硬切的话它会变成一片半透明剪影贴在洞口上，像贴纸。
3. **火星**：沿火线边缘生成小粒子，`lighter` 往上飘、边飘边暗，烧穿那 1.4 秒里最密。
4. **收尾**：烧完 `clearRect` + `opacity` 淡出 0.26 秒，把 canvas 和提示文字都从 DOM 里删掉，**同时解除 `body.intro-lock`**（开屏期间锁滚动）。点击按阶段分工见上面那段；提示文字由 `hint()` 换（等点击是「轻点，烧掉这张纸」，烧起来就变「轻点跳过」）。

四个坑（以后再动这块先读）：

- **千万别把本地图片 `drawImage` 进要做像素读写的 canvas**。`file://` 双击打开时，本地图片会把画布「污染」，`getImageData` 直接抛 `SecurityError`：烧纸永远不开始、8 秒兜底也一起哑掉，表现就是**「点哪里都没反应」**（本地双击打开必现，`http://` 或部署后正常，所以很容易只在本地踩到）。现在七团改成 DOM `<img>`、canvas 里只画纯色，画布永远干净；另外 `startBurn()` 里整段包了 `try/catch`，真读不出来就淡出直接进站 + 提示一行原因，绝不会把人卡在黑屏。
- **canvas 自己的 CSS `background: #000`** 会一直垫在下面，像素 alpha 归 0 也没用，整片照样黑的——所以起烧前第一件事就是把 `background` 换成 `transparent`，烧掉的洞才会真的透出网站。
- 逐像素那段**不必跑满 60fps**：`now - lastBurn >= 24` 挡一下，25~40fps 看着正好，还省电。
- canvas 像素尺寸封顶 `1600×1000`（`layout()` 里 `Math.min`），CSS 照样铺满 100%，再大只是白烧 CPU。窗口尺寸变了：**没开烧就重排**，已经开烧就不动（不然像素和纸对不上）。
- **别在点击那一刻做重活**：早先版本点下去要现算「每像素离火种多远 + 两次噪声」，1280×800 就是 160 万像素 × 2 次噪声，手感就是「点了没反应」。现在噪声跟位置无关，`kick()` 时趁 `requestIdleCallback` 先烤进 `noiseOff`，点下去只补一遍距离（实测点击到第一帧火 60~70ms）。
- canvas 是 `getContext("2d", { willReadFrequently: true })` 拿的：开烧要 `getImageData` 读整屏，不声明的话某些显卡上会走 GPU 回读、同步阻塞几百毫秒，同样会让人觉得点了没反应。
- `index.html` 里还内联了一段**极早兜底**：`main.js` 是 `defer` 的，弱网首访时它还没跑起来，这段会在那段时间里接住点击，直接把开屏淡掉进站；`window.__introReady` 一置位它就把自己的监听摘掉，不跟主逻辑抢手势。

系统里开了「减少动态效果」（`prefers-reduced-motion: reduce`）的人**完全不播**，直接进站。

## 二、她是「怎么跑出屏幕的」（重要）

角色是一张「只露头」的透明 PNG，页面运行时她其实是沿着一条贯穿整个窗口的横栏平移：

1. **横栏是 CSS 画的**（`.shelf`），宽 `100vw`、用 `left: 50%; margin-left: -50vw` 拉到窗口边缘，所以视觉上是一条从屏幕最左贯穿到最右的台沿。颜色取自她原先那张图里的横栏：主体 `#844a7b`、描边 `#39162a`、顶部高光 `#b07aa0`。
2. **跑道同样铺满窗口**（`.runway`，`width: 100vw`），角色 `.runner` 绝对定位在跑道中轴，初始位置就是「屏幕外」，所以页面加载时看不见她。
3. **点一下**：从 `<template id="runnerTpl">` 克隆一只，JS 算出「完全跑到屏幕外」需要的位移 `= 跑道一半 + 角色一半 + 12`，把她从这一侧屏幕外送到另一侧屏幕外，同时把 `--dur` 按速度算好（`RUN_SPEED = 0.42px/ms ≈ 420px/s`，单趟限制在 2s–6.8s 之间）。
4. **同时好多只**：每次点击都是新建一份节点，互不影响，同屏最多 `MAX_RUNNERS = 10` 只；每只大小随机（`--k` 在 `K_MIN`–`K_MAX` = 0.42–0.76 倍之间，上限就是 `--imgw` 的原始尺寸，再大会顶出舞台；特邀嘉宾的上传图再乘 0.78，因为照片多半比她的头大一圈）、速度随机浮动 ±30%、起跑延迟 0–320ms，所以连点也不会完全叠在一起。跑完 `animationend` 直接把自己从 DOM 里删掉，不会越积越多。
5. **跑动感**：外层 `.runner` 走 `translateX` 横穿，内层 `.bob` 叠加 `jellyRun` 挤压拉伸（按正弦曲线一伸一缩，`transform-origin` 在脚底，900ms 一轮、匀速不减速，所以不会一顿一顿）；图片本身用 `scaleX(var(--flip))` 处理朝向，素材朝左，往右跑时镜像。
6. **老台词已经整块下线**：舞台中间原来打台词的那块（`#stageSay`、`.stage__say`、`STAGE_SAY_MS`、`stageSay()`、`is-muted` 那一套）全部删掉了，`speakOn()` / `speak()` 留成空函数只为不动 `spawnRun()` / `petRunner()` 里那一堆调用点——所以跑出来、被摸都**不出字**，只出声。中间短暂出现过一排跟着音乐跳的柱子也已删掉；现在这个位置放的是「说话字幕」（谁在出声就显示那句的日文+中文），细节见下面「舞台中间那块」。
7. 每次点击方向左右交替（`fromSide` 取反），所以下一只会从另一侧冲过来。
8. **横向溢出要裁掉**：她靠 `transform: translateX()` 跑到屏幕外，而 transform 会把「可滚动区域」撑大——手机上页面因此能横向拖动，贴底那条桌沿就会跟着抖、甚至整条刷不出来（开着 Auto 连续召唤时最明显）。所以 `html` 上写了 `overflow-x: clip`：只把多出来的那点裁掉，不建滚动容器，`scrollWidth` 实测恒等于窗口宽（390 宽时 390，改之前会变成 437）。
8. **炫彩款**：每只出场时按 `CONFIG.rainbowChance`（默认 0.02，即 2% ≈ 平均 50 次一只）掷一次骰子，中了就加上 `.runner--rainbow`：多一层旋转的彩虹光晕（`.bob::before` 的 conic-gradient，3 秒转一圈）+ 图片本身 `hue-rotate` 色相流转（1.6 秒走完一圈色环，比原来的 3 秒快一档），还会说它自己那组台词、撒一把星星。另外有保底：连续 `CONFIG.rainbowPity`（默认 200）次没抽到，下一次必定给一只，避免运气背的时候点一整晚都见不到。

9. **摸头**：她跑出来的时候，鼠标点她身上就算摸头——她整体被按扁再弹回来（`petSquish`，一次 340ms）、脑袋上撒几颗星星、说一句专属台词（`CONFIG.petLines`，炫彩款用 `CONFIG.rainbowPetLines`），同时一只灰紫色的手套从上方落下来在她头上摸。**按住她才摸**：按住不放就一直摸（每 720ms 按下来一次，她也跟着一下一下地 Q 弹），手松开就停；轻点一下也算摸了一下（最短 460ms）。点她**不会**再冒新的一只（事件被 `stopPropagation` 拦住），想叫新的就点空白处或按钮。

### 舞台中间那块：现在是说话字幕（台词 → 节奏条 → 删除 → 字幕）

这一块换过四次：

1. 最早是打台词的（`#stageSay` / `.stage__say` / `STAGE_SAY_MS` / `stageSay()`），用户要求「一个字都不要」，整块删掉，`speakOn()` / `speak()` 留成空函数只为不动 `spawnRun()` / `petRunner()` 那些调用点。
2. 接着换成一排跟着背景音乐打拍子的柱子（`#stageViz` / `.stage__viz` / `VIZ_BARS` / `vizBuild()` / `vizStep()` / `vizStart()` / `vizNoise()`，设置里加了「节奏动画」开关）。
3. 柱子也按用户要求删干净，位置空了一段时间。
4. **现在是字幕条**：原来那行「……你去哪儿了？我等你好久了」（`#stageHint`）还在原位，但只要有人声在响，它就淡出、换成当前这句的**日文原话 + 中文小字**，声音停了再停留 `SUBTITLE_HOLD`（700ms）淡出、提示字回来。

怎么工作的（就三件事）：

- `#stageSub`（`.stage__sub`，里面 `#stageSubJa` / `#stageSubZh` 两行）和 `#stageHint` 叠在同一个位置（`position:absolute; left:50%; top:27%`）。字幕显示时给提示字挂 `.is-mute { opacity: 0 }` 让位，不靠改文本。
- `main.js` 里的 `SUBTITLE` 是**一张表**，键就是 `assets/audio/voice/` 里的文件名（`"ganbei2.mp3": { ja: "愛と運命に。", zh: "敬爱与命运。" }`）。`attachSubtitle(audio)` 给一个 `<audio>` 挂 `play`/`pause`/`ended`/`error` 四个监听，播放时用 `currentSrc` 取文件名回查这张表；**查不到就什么都不显示**（宁可没有，也不显示错的）。
- `subOwner` 记着当前字幕属于哪个 `<audio>` 元素。因为语音是单通道抢占（后到的把人声停掉换 src），换人时旧音轨的 `pause` 回调会来收字幕，靠 `a !== subOwner` 判断直接跳过，不会把新字幕收掉。所以「举杯喊话」被「摸头」打断时，字幕会立刻换成摸头那句，不用额外写逻辑。

**留一条经验**（以后再加任何"跟着音乐动"的东西都先读这段）：第一版是用 Web Audio 的 `AnalyserNode` 读真频谱，结果一开音乐就没声音、页面还卡住——`createMediaElementSource()` 会把 `<audio>` 整个拽进 `AudioContext`，只要上下文不是 running（自动播放策略、设备切换、切后台都会），整条音频就静音，上下文和播放器抢时钟时还会拖住主线程。**音频路径就保持一个裸 `<audio>` 元素，不要接 Web Audio。**

### 摸头的那只手：手套动画（跑道上的和右下角的共用）

`assets/img/glove.png` 是**一张静态图**（476×508 透明底），用的是原作里那只灰紫手套（从 `Darling_Standby.png` 裁出来的官方素材）：从右上伸下来、掌心朝左下。换图时直接覆盖同名文件即可，`.glove` / `.corner-glove` 的 `aspect-ratio: 476 / 508` 要跟着新图的宽高比改。

- **播放**：`.glove__hand` / `.corner-glove .glove__hand` 用 `background-size: 100% 100%` 铺满整个盒子（单张图，不再有逐帧 `background-position`、也没有 `glovePat` 这个 keyframes 了）。指头不再自己抖，摸头的感觉全靠下面两层整体的落/起和横向抹动。
- **动作分两层做，所以看起来像真在摸**：
  1. `@keyframes glovePress`（挂在中间的 `.glove__arm` 上，720ms 一个来回）：手先抬在她的斜上方（`translateY(-13%)` + `rotate(-5deg)`），30%（约 216ms）落到头上，46% 再往下按到 `translateY(14%)`，58% 起手，100% 抬回去。旋转中心故意放在**画面右侧外**（`transform-origin: 130% 96%`），所以转起来是「整条手臂抬落」而不是原地晃。**手套不跟着角色镜像**：素材本身就是「手从右上伸下来、掌心朝左下」，一旦跟着 `--flip` 翻过去，手的落点会跑到她头的另一侧、和她隔开一大截（向左跑和向右跑看起来完全两个位置，就是这个 bug）。两边朝向都用同一只手、同一个落点，才一致。
  2. `@keyframes gloveRoll`（挂在 `.glove__hand` 上，同 720ms）：主体是**整只手横着来回滑**（`translateX` ±14%，等于手掌在她头发上真的抹了一段），再绕手腕（`transform-origin: 76% 90%`）补 ±4° 的倾角。旋转别加太大——转多了手会从她头上抬起来，"摸"就变成"挥手"了。
  3. 单张静态图之后没有逐帧微动了；想再要一点指头的小抖动，得另外把 `glove.png` 换回序列图。
- **为什么会跟着她的头一起下沉**：她被打扁是 `scale(1.08, 0.9)`（脚底为原点），头顶大约下沉 10% 的身高 ≈ 手套高度的 17%；所以手套的「按住」那两帧 `translateY` 也给到 12–14%，两者基本同步，手不会浮在她头顶上方。
- **跑道上的**：`.glove` 是 `.runner` 的子元素，`left: 50% / bottom: 47% / width: 40% / margin-left: -12% / aspect-ratio: 476/508 / transform: rotate(-9deg)`（`margin-left` 是把手往她头中间挪一点，改这个数就能左右挪手），全是角色盒子的百分比，所以她随机变大变小时手同步缩放、位置不偏。出现条件是 `.runner.is-petting`：`pointerdown` 加上，`pointerup` / `pointercancel` / `pointerleave`（以及窗口上抬起）后摘掉。
- **右下角的**：`#cornerGlove` 是 `position: fixed`（`z-index: 7`，压在桌沿和小动画上面），位置和大小都按 `--corner-w` 换算，所以和她的头是同一个相对位置。按住她（`.corner-gif--back` 接了指针事件）就加 `.is-on`，松开/移出摘掉。
- **被摸的她也 Q 弹**：跑道上的是 `petSquish` 挂在 `img` 上（不是 `.bob`，这样跑动的 `jellyRun` 不会被顶掉，两个挤压能叠在一起）；右下角是 `#cornerGif` 单层（`#cornerGifFront` 已经 `display: none`），用的是**连续动画**、不是「按一下弹一下」：
  - 按住时 `.corner-gif.is-squish` 同时挂两条 animation：`cornerPlay 830ms steps(20) infinite`（她自己的小动画，不能丢）+ `cornerPet 720ms cubic-bezier(0.4, 0, 0.35, 1) infinite`（被摸的形变）。`cornerPet` 和手套的 `glovePress` **同为 720ms、同一拍**，所以手落下来她正好被压扁、手抬起来她正好弹回，两边不再是各弹各的。
  - `cornerPet` 里除了竖向压扁（最深 `scaleY 0.93`），还给了一点点横向撑开（`scaleX` 最深 1.078）、顺着手的 `rotate`（±0.55°）、`translateX`（±0.6%）和往下沉（`translateY` 最深 0.7%）——这样看起来是「被手压下去」而不是原地缩放，松手也不会有生硬的断点。
  - 松手走 `.corner-gif.is-settle`（`cornerSettle 320ms both`：1.04/0.94 → 0.996/1.006 → 1/1，先稍微回抽一下再归位），320ms 后由 JS 把 class 摘掉；`cornerSettle` 是**一次性**的，所以末尾一定停在 `scale(1,1)`，不会留一个歪的姿势。
  - `transform-origin: 50% 100%`（脚底），所以压扁是往下沉、头顶始终贴着手。这里有几个坑：
  1. **桌沿不能跟着缩**。她和桌沿是**同级兄弟**（她 z4 → 桌沿 z5），桌沿是 `position: fixed`、永远不参与任何 `transform`——因为一旦父元素有 `transform` 就会新建层叠上下文，桌沿就没法再"压"在她身上了（试过套一个 `.corner-scene` 一起缩，她就浮到桌沿上面来、脚底露出缝）。
  2. **回弹曲线不能过冲**。松手那条 `cornerSettle` 用单调的关键帧（1.04/0.94 → 0.996/1.006 → 1/1）+ `cubic-bezier(0.22, 0.9, 0.3, 1)`，不能换成带弹性的 `cubic-bezier(0.3, 1.5, 0.5, 1)`。
  3. **竖向 0.93 是观感上限**：再扁她会糊成一片（早先用 A/B/C 双层素材时压过 0.93 还会在身体遮罩分界处露出桌沿那条线，现在单层了不会露线，但这个数值留着没动）。想让她"更扁"就加 `scaleX`（横向撑开更好看）；现在已经给到 1.078。
  4. **`cornerApply()` 会重启动画**。它每次把 `style.animation` 清成 `none` 再 reflow 再置空，会把这一层所有动画（包括 `cornerPet` / `cornerSettle`）重来一遍，所以 `startCornerPress()` 里必须先 `cornerShowPet()` 再 `cornerSquish()`，顺序反了按压动画会被打回第一帧。现在只有一套素材，`cornerShowPet()` 不会重贴图，这个顺序问题已经不会触发。
- **节奏对齐**：`main.js` 的 `PET_LOOP = 720` 对应 `glovePress` 的时长；`PET_FIRST = 200` 是每一下她被打扁的时刻（手套正好落到头上），`PET_MIN = 460` 让快速点一下也能看见她弹一次。按住期间 `startRunnerPress()` / `startCornerPress()` 一直排下一拍，松开就 `stop...Press()` 清掉计时器和 class。
- **为什么长按完不会多冒一只**：以前舞台本身也接「点一下就冒一只」，长按摸头松手时浏览器算出的那次 `click` 往往落在舞台上（她早跑走了，手指是抬在空白处），于是白送一只；当时的补丁是 `stageClickGuardUntil`（`pointerdown` 到手套/窗口上任何一次 `pointerup` 都把舞台点击屏蔽 800ms）。现在**舞台的 click 监听已经整块删掉**了——中间那块只显示文字，点空白处、点标题都不召唤，只有「干杯 / 特邀嘉宾」两个按钮能叫她出来，所以这套屏蔽其实已经用不上（函数还留着，不影响）。
- **想换成自己的手**：直接把 `glove.png` 换掉就行（PNG、透明底，长宽比不用管，CSS 里 `.glove` / `.corner-glove` 的 `width` 加 `aspect-ratio` 会跟着你给的比例走；改完顺手把这两个 `aspect-ratio` 也改成新图的宽高比）。

**换角色素材时**：新图只要裁到内容边界（底部就是横栏那条线）就行，把 `--imgw` 换成你想要的大小，其余自动适配。如果新图底部留了透明边，会在横栏上露出空隙，把透明边裁掉即可。

### 特邀嘉宾（上传一张图，就用它跑）— 按钮在主按钮右边

1. 点「＋ 特邀嘉宾」→ 没选过图就直接弹系统选图框（`#guestFile`，`accept="image/*"`，藏在页面里）；选过图之后再点，就直接放一只出来。
2. 选好图：`loadGuestFile()` 用 `URL.createObjectURL` 拿地址，先 `new Image()` 探测一下确实能解码，再存进 `guestSrc`，换图时把上一张 blob `revoke` 掉（不然内存一直涨）。按钮变成「✓ 特邀嘉宾 · 就位」。
3. 出场走的是同一个 `spawnRun({ src })`：只是给节点多加一个 `.runner--guest`、把 `img.src` 换成上传的地址。所以跑动、Q 弹、出屏、多只同屏、摸头、炫彩、音效**全部自动复用**，没有第二套逻辑。
4. `.runner--guest img` 用 `object-fit: contain` + `object-position: 50% 100%`：正方形的照片、竖图、横图都完整显示、比例不被拉坏，脚踩在横栏上。尺寸再乘 0.78，不然一张照片会比她的头大一圈。
5. 左下角的「换嘉宾」是个小胶囊（一开始隐藏），选过图才出现，再点一次换一张。

### 左下角的「音乐」按钮

- 就是两个小胶囊贴在桌沿上方（`.dock`，`bottom: calc(var(--ledge) + 12px)`，`z-index: 7`）：左边「音乐」用 `recorder.png`（现画的像素磁带）开/关，右边「换歌」直接跳到另一首开始放（当前是关的也会顺手打开）。
- **手机上折成一只兔子**（`@media (max-width …)` 那段）：五个按钮收进一个 `.dock__more`，按钮图就是 `assets/img/dock-usagi.webp`（`scaleX(-1)` 左右翻转，坐在桌沿上沿、贴着屏幕左边靠墙）。展开时 `.dock__list` 用 `width: max-content; min-width: 0; padding: 5px` 收紧，五个格子同宽（手机实测 77×34、面板 187×199），不会留一片空白。这个按钮在 CSS 里把胶囊底、边框、阴影、`tap-highlight` 全清掉了，深色主题另有一条 `html[data-theme="dark"] .dock__btn.dock__more,…` 的覆盖——不然深色下会残留一块深紫方块。
- 音源是 `assets/audio/bgm/` 里的 **7 首日常轮播**（`01-welcome-shot` … `07-damnation`，都在 `BGM_LIST` 里），点开时从第一首开始，**正序**放：01 → 02 → … → 07 → 回到 01（`bgmPickIndex()` 就是 `(bgmIdx + 1) % BGM_LIST.length`，`ended` 里接 `bgmPlayNext()`），不随机跳、也不是单曲循环；「换歌」按钮同样往后接一首。另外两首完整的歌（`08-friends-wine` / `09-christmas`）不在轮播里，只在「事件」面板点开时循环放。
- **原曲是 48kHz / 24bit / 双声道的 wav，一首 20–40MB，直接塞进仓库给 GitHub Pages 太重了**。所以前七首放的是裁过的小版本：每首取一段 75 秒（从 12% 处开始，避开前奏）、混成单声道、降到 22050Hz，再编成 **96kbps 的 mp3**，一首 0.88MB 左右、七首合计约 5.9MB。两端各有 1.2 秒淡入淡出，切歌不炸耳朵。**第八首 `08-friends-wine.mp3` 和第九首 `09-christmas.mp3` 是完整的歌**（187 秒 / 84 秒），不做裁剪，只把原来的 192kbps 立体声重编成 **96kbps 立体声（44.1kHz）**，体积各从 4.3MB、1.9MB 降到 2.2MB、1.0MB；它们只有被抽到或被点开事件时才下载（`preload="none"`），不影响首屏。换过文件就把 `main.js` 的 `BGM_VER`（现在是 `?v=2`）改个数字，免得老访客吃到浏览器缓存。
- **「干杯之歌」的派对模式**：只有**真的听到这首歌**才进（`bgmAudible()`：`paused` 为假、`readyState ≥ 2`、`currentTime > 0`、选的正是 `BGM_PARTY`——只是选中了、被自动播放策略拦了、缓冲卡住、暂停了都不算，平时右下角照常播它自己的小动画）。进了之后 `syncParty()` 给 `<body>` 加 `.is-party`：跑道上每一只（`.runner .bob` 走 `partyBounce`，底子就放大到 1.2 倍，再一伸一缩到 1.4 倍）**不管有没有被摸，一直 Q 弹拉大**；右下角那一只只换形态、**不跟着蹦**（她很轻，蹦起来反而抢戏）；同时 `partyOn` 置真，`playSound()` 直接返回、`stopAllSound()` 掐掉正在响的、炫彩那一声和摸头语音也一起停——**只留 BGM**。歌放完、切歌、暂停、缓冲、播放失败都会再判一次（`playing` / `pause` / `ended` / `waiting` / `stalled` / `timeupdate` 等事件都挂了 `syncParty`）。系统开了「减少动态效果」时这个蹦跳会关掉，逐帧动画照播。想换触发歌就改 `BGM_PARTY`。
- 想换回完整版或换别的歌：把文件丢进 `assets/audio/bgm/`，改 `BGM_LIST` 就行（mp3 / m4a / wav 都认）。音量在 `BGM_VOLUME`（0.45）。
- 文件是点了按钮才去拉的（`preload="none"`，不占首屏流量）；`play()` 是 promise，被浏览器 autoplay 策略拦下或者文件丢了，会弹一行提示而不是静默失败。

## 三、右下角小动画（平时是 A/B 随机，被摸换 C，听到「干杯之歌」才变身成 C07）

右下角那个小的她，有两种形态。

**平时（和刚上线那版一模一样）**：`corner-a.png` / `corner-b.png` 两套 21 帧随机轮播，被摸时换成 `corner-c.png` 的托腮侧躺姿态。盒子 `width: var(--corner-w)`、`aspect-ratio: 352 / 365`、`bottom: 0`，`background-size: 2100% 100%` 配 `steps(20)`、830ms 一圈；`CORNER_LOOP = 830`，`cornerSwitch()` 每 3–6 圈换一张，切换对齐到圈末，看不出接缝。手套 `right: 0.22` / `bottom: 0.60` / `width: 0.40`（都是 `--corner-w` 的倍数）。

**听到「干杯之歌」时（变身）**：`body.is-party` 那段 CSS 把同一个元素整体换成 `corner-c07.png`——宽 `calc(var(--corner-w) * 1.15)`、`aspect-ratio: 624 / 560`、`bottom: calc(var(--ledge) - 3px - var(--corner-w) * 0.12)`、`background-size: 2400% 100%` 配 `steps(23)`、990ms——只有这一条逐帧动画，没有蹦跳（`partyHop` / `partyGrow` 已经删掉，她变身后原地演动作，蹦的是跑道那群）；手套同时改成 0.27 / 0.72 / 0.50（跟着抬高的脑袋走）。因为 `cornerApply()` 写的是行内 `background-image`，CSS 那边必须带 `!important` 才盖得住；`cornerSwitch()` 在 `partyOn` 为真时直接返回，免得把逐帧动画打回第一帧；歌停了 `syncParty()` 会再调一次 `cornerSwitch()`，恢复 A/B 轮换。

- **C07 的来历**：原始 GIF 是 1280×720、**纯白底**、角色在中下偏右一小块。直接把 GIF 放上去会带一块白方块，所以先离线处理成序列帧：裁一块固定窗口（x 292 / y 110 / 624×560，取「站着」和「摊平」两种姿态的并集）→ 白底抠成透明 → 24 帧按顺序拼成一行（每帧缩到 384×345）→ 存成 `corner-c07.png`（9216×345，141KB）。平时不加载它，只有变身后才会被请求。
- **变身时只用一层**：C07 画的是她整个人站在/趴在桌面上，没有「头发垂在桌沿后面」的部分，所以 `#cornerGifFront` 直接 `display: none`。
- **平时是两层**：`#cornerGif`（`--back`）放完整那张，压在桌沿后面；`#cornerGifFront`（`--front`）放 `corner-*-body.png`（底部条带里的头发整片抠成透明），`z-index` 比桌沿高，只用一条底部条带 mask 露出来（`calc(100% - var(--ledge) - 4px)` 往下）。于是同一条分界线上头发在下面、身体在上面，看着就是「身子扒在桌沿上、头发垂在桌沿后面」。分界故意放在桌沿顶边**上方 4px**：落进桌沿里面，那条描边就会从她身上穿过去，摸头时像多了一条线。
- 想换成自己的动画：准备一张「一行 N 帧、透明底」的序列图，替换对应 png，把 `2100%` / `steps(20)` / `830ms`（平时）或 `2400%` / `steps(23)` / `990ms`（变身）按 `N*100%` / `steps(N-1)` / 你的总时长改掉，再把 `main.js` 的 `CORNER_LOOP` 一起改。
- **被摸的时候只有语音，屏幕上不出字**：按住她（每次新的 `pointerdown`）会从 `assets/audio/voice/ps1~5.mp3` 里随机挑一条播，规则是「一次只说一句」——正在说的时候再摸不会打断、也不会叠第二条；这一条完整放完（`ended`）之后再冷 3 秒才允许下一次触发，所以狂点也不会变成机关枪。随机时会避开上一句（`psPick()`），不会连着说同一句。五条语音时长分别是 4.99 / 2.64 / 2.16 / 4.44 / 4.49 秒。想加第六条就往 `PS_LIST` 里加路径，想改冷场时间改 `PS_COOLDOWN`（现在 3000 毫秒），想调小声音就用「设置 → 音量 → 语音」，想彻底关掉就取消「设置 → 声音」总开关，或者把 `PS_LIST` 清空。
- **她不出字幕**：原先那块「贴在她背后飘一句话」的 `#cornerSay` 已经整块删掉了（连同 `CONFIG.cornerLines`、`CORNER_SAY_MS`、`el.cornerSay` 一起），右下角按住她只出声、不显示任何文字。跑道上那只现在也一个字都不打了（原先打台词的位置现在是空的）。
- **底下那条桌沿**（`.desk-edge`）是 `position: fixed`、铺满整宽挂在视口底部的一条渐变条（`z-index: 5`，压在 `#cornerGif` z4 上面），所以她的下半身被压在后面——看起来就是站着/扒着桌边，不会浮空。页脚也留了同高的下内边距，滚到底不会被盖住。
- **桌沿厚度跟着她的宽度走**：`:root` 里 `--ledge: calc(var(--corner-w) * 0.23)`，她多宽沿就多厚，所以她被遮住的高度永远是身高的 22%，永远坐实在沿上（四档实测 1280/900/760/390 宽 → 沿 38/27/28/22px，遮挡比例全是 0.222，沿底边与视口底齐平）。想让沿更厚/更薄，改这个 0.23 就行。

## 三·二、柜台那只玻璃杯：重调 / 干杯

点桌上的空杯子（`#deskCup`）弹出两个按钮：**重调**把她收回柜台后面（回到平时趴着的样子），**干杯**让她站起来演一整套。

- **六段，一条时间轴**：举杯 2.0 秒 → 喝酒 3.58 秒 → 醉 3 秒 → 闭眼笑一小段 1.0 秒 → 睁眼 0.22 秒 → 待机一直循环。第三段原片（`FemmeSoule_Result_A2.gif`）只有 13 帧 0.54 秒，所以在这一段里**循环播放直到满 3 秒**（`CUP_DRUNK_MS = 3000`），不是只演一下就跳。第四段取自 `FemmeSoule_Standby_A05.gif`（48 帧 2 秒，抠完合并成 6 帧），只放**前 3 帧**：醉完先这么笑一下，别一直闭着。第五段只借待机的 `51（闭）` 和 `52（半睁）` 两帧（100/120 毫秒），把眼睛从闭着睁开——不借这一步，她会从「闭眼笑」一帧跳到「睁眼待机」，很硬。最后一段循环到底，不会自己停。
- **为什么这么接**：醉酒那帧是闭眼笑，A05 也是闭眼笑，所以第三段到第四段没有跳变；第四段结束时还是闭眼，正好接第五段的闭→半睁，最后落到待机的第一帧（全睁）。这里有个坑：待机尾部那 4 帧 `49/50/51/52` **只有 51 是闭、52 是半睁，49 和 50 本来就是睁着的**。过渡段要是从 49 开始，就变成了「闭着笑 → 猛一下睁眼 → 又眨一下 → 再睁」，看着像抽搐。所以过渡单独用 `blinkIn`（只有 `51/52`），而待机里偶尔眨那一下才用完整的 `blink`（`48 睁 → 49/50 → 51 闭 → 52 半睁 → 44 睁` 是素材原来的连续帧，接回去没有位移跳）。待机那段只循环「睁眼呼吸」5 帧（1.68 秒一轮），眨眼**不放在循环里**——放里面就等于每 1.68 秒眨一次，太密。现在是 tick 自己排期：刚进待机隔 `CUP_BLINK_FIRST`（8–14 秒）眨第一下——别设太短，不然刚睁眼没几秒又眨，看着像抽，之后每次间隔 `CUP_BLINK_GAP`（6–12 秒），平均差不多 9 秒眨一次，实测 6.0 / 6.4 / 10.7 / 9.0 秒。眨眼那 0.25 秒里 `cupPhase` 仍然是 `standby`，所以照旧能摸；呼吸的相位不重置，眨完会接着上一帧往下走，差一帧的位移看不出来。
- **素材**：四个 GIF 都是 1280×720 纯白底，Pillow 逐帧 `convert("RGBA")` + 压白底就能完整解出（不用 `omggif`）。抠白底三步：`dist = (255-rgb).max()` 阈值 26 找出背景 → 从四边做连通域传播，只吃能走到画面的那片白（角色身上的浅色衣服不会被误伤）→ alpha 高斯羽化 0.7，边缘再做一次去白 `c = (c - 255(1-a)) / max(a, 0.22)`，深色主题下头发和角外圈不会有白边。相邻完全相同的帧合并（243 → 53 帧）。
- **图集**：`cup-anim.webp`，12 列 × 5 行，**格子 511×360**，内容缩到 340 高、上下各留 10px 全透明。这 10px 是给「半像素渗色」上的保险：`background-position` 就算因为缩放差半个像素，漏出来的也是空白，不会把上一行的帧串进来（之前那版她头顶和胸口漂着细线就是这个原因）。各段的起始帧和每帧时长写在 `main.js` 的 `CUP_ANIM.segs` 里（`cheers 0` / `drink 11` / `drunk 32` / `a05 38` / `blinkIn 51` / `blink 49` / `standby 44`），图集里的排列顺序和播放顺序基本一致，只有 `blinkIn` 和 `blink` 是从待机那段尾巴上截的（所以它们的 `start` 比 `standby` 还靠后，并不是新加的格子）；`syncCupScale()` 会根据 `segs` 里最后一帧自己算行数，所以加段不用改 CSS。
- **播放**：`playCupRoutine()` 用 `requestAnimationFrame` 算累计时间，`syncCupScale()` 把单格显示宽高 `Math.ceil` 成整数像素、`setCupFrame()` 位移永远是整数。图集只在鼠标移到杯子或打开菜单时才请求。
- **位置**：`.corner-anim` 的 `width: calc(var(--corner-w) * 1.95)`、`aspect-ratio: 511 / 360`、`right: calc(env(safe-area-inset-right, 0px) - var(--corner-w) * 0.25)`、`bottom: calc(var(--ledge) * 0.2)`。
  - `right` 是**故意往右探出屏幕**的，探出量是 `--corner-w` 的 25%（1280 宽时约 42px，右缘落在 1322），右边发尾被切掉一截很正常。`env()` 后面带 `0px` 兜底，横屏刘海机上 44px 的安全区会把这 42px 的溢出抵掉，不会压进刘海。别再套 `max(8px, …)`，那会把溢出抵消掉、她又退回贴边。
  - `bottom` 只跟桌沿厚度挂钩，她就沉在桌沿后面一截、只露出上半身（1280×800 时盒子底在 794，桌沿上沿 768，腿被桌沿压住约 26px）。**注意这里没有再加「补透明间隔」的补偿**：图集里每格上下本来就各留 10px 透明，盒子底比画面底低约 6px 是固定的，加不加补偿只是整体上下平移几像素，直接用 `--ledge * 0.2` 最直观。
  - 盒子不裁切内容，屏幕窄时被边缘切掉更多也是允许的。
- **杯子不跟着她动**：干没干杯，杯子都停在同一个位置（`right: … + var(--corner-w) * 0.99 + 5px`，末尾那 `5px` 是统一往左挪的余量）。所以她站起来往右移以后，杯子就落在她左侧身位那一块，靠下面的 `z-index` 保证不被裙子压住。
- **杯子盖在最上层**：`.desk-cup` 的 `z-index` 是 `6`，比她的盒子（`4`）和桌沿（`5`）都高，所以裙摆和桌面横条都不会盖住杯子；菜单气泡是 `8`，仍然压在杯子上面（点开时不会被杯子挡）。
- **站着的时候趴着那只退场**：`body.is-cup-standing .corner-gif { opacity: 0; pointer-events: none }`，连点击一起收掉，免得点到看不见的旧位置把手套唤出来。
- **站着那只自己也能摸**（启动态摸头）：**待机和醉酒两段都能摸**（`CUP_PET_PHASES = ["drunk", "standby"]`），举杯 / 喝酒 / 中间笑那一小段 / 眨眼演到一半按下去都不打断她；醉酒那 3 秒照走，时间到了自己往下演，手感不受影响。按住的反应和趴着那只同一套——同一只手套（`.corner-glove` 换成站着用的落点：`bottom: --corner-w * 0.9`、`right: … + --corner-w * 0.25`、`width: --corner-w * 0.42`、`rotate(-20deg)`，手从右侧伸进来压在她头顶右半）＋ 随机一句语音（`cornerVoice()`，只有声音没字幕）＋ 同一条 720ms 的 `cornerPet` 一压一弹，松手 460ms（`PET_MIN`）后软着弹回待机。想让 A05 那 2 秒也能摸，把 `"a05"` 加进 `CUP_PET_PHASES` 就行。
- **换神情不用重拼图集**：她平时是 JS 每帧改 `background-position` 演的，所以摸头时**在盒子上再盖一层** `.corner-anim::after`——按下先 `is-pet-lag`（`cup-pet-14.webp`，被摸到愣住），1.2 秒（`CUP_PET_LAG`）后切 `is-pet-happy`（`cup-pet-15.webp`，闭眼笑）。这两张单格同样是 511×360（内容 340 高、上下各 10px 透明），和 `cup-anim.webp` 的格子严丝合缝，铺上去不会错位；两层各管各的，图集和别人都不用动。想换表情就替换这两个文件，想改「愣多久才笑」就改 `CUP_PET_LAG`。
- **摸头期间底下的图集要关掉**：被摸那两张是「站直的她」整张图，底下的图集要是还演着（尤其醉酒那段是抱胸姿势，轮廓比站直宽），就会从新图透明的地方透出来，看着像两个她叠在一起。所以 `.corner-anim.is-pet-lag / .is-pet-happy` 里用 `background-image: none !important` 把图集压掉（`!important` 是必须的——`background-image` 是 JS 写在 inline style 上的），松手一去掉 class 就自动恢复，JS 那边不用管。副作用也正是想要的：醉酒态被摸会立刻「醒过来」站直，松手就接待机。
- **这两层必须硬切，不能淡入**：底图是在同一个 class 里被关掉的，覆盖层只要还留一点 `opacity` 过渡，中间就有一小段「底图已经没了、上面还没亮」的空窗——实测 90ms 的 `transition` 会漏出 11 帧，看起来像她闪一下消失（下半截还沉在桌沿里，所以尤其像「黑一下」）。现在 `.corner-anim::after` 没有任何 `transition`，两个状态在同一次样式计算里到位，逐帧采样确认空窗 0 帧。
- **两张图提前解码**：只写 `new Image()` 是只下载不解码，真正解码还是会拖到第一次上屏那一下，那一刻要是正好被别的事占着（比如开场那句语音在解码），又会先空一帧。所以 `warmCupPet()` 在 `bindCupPet()` 和打开杯子菜单时就把两张图 `decode()` 掉，摸的时候直接能画。
- **按住的范围**：`.corner-anim` 的 `pointer-events` 从 `none` 改成了 `auto`（另加 `touch-action: none`），盒子是矩形，透明的地方按下去也算摸她——和趴着那只一样。盒子右上方和「Auto」按钮只有约 12px 高的重叠，按钮中心和下半部分照常能点。
- **两段语音**：进举杯喊一声「干杯」（`ganbei1–5` 随机，1.2–2.4 秒），进喝酒段后再**过 1 秒**喊一声（`yinjiu1–4` 随机，1.9–2.3 秒，延迟值见 `CUP_VOICE_DELAY_DRINK`），两条各自随机、不会连着抽到同一句。
- **语音同一时间只响一个**：后触发的那条直接把前面那条掐掉换自己——`cupVoicePlay()` 里先 `pause()` 再换 `src`，不等上一条说完。要一声不剩地把整条听完（比如摸她的时候），用 `cupVoiceStop()`：它除了掐断正在响的，还 `cupVoiceSeq++` 让已经排上、还没到点的延迟声一起作废。按现在的长度其实撞不上：喝酒那声最晚 3.0 + 2.3 = 5.3 秒就说完，醉酒段 5.6 秒才开始，摸头永远等得到；这条闸门留着是防以后换个更长的音频。
- **空闲自语（没人理她的时候自己开口）**：连续 `state.idleGap` 秒没有任何操作（点击 / 按键 / 滚轮 / 触摸，故意没挂 `mousemove`，光标随手一晃不算），就随机抽一组两句话连着说完：`ps6_1 + ps6_2`、`ps7_1 + ps7_2`、`ps8_1 + ps8_2`（单句 4.9–9.2 秒，一组 10–17 秒）。它走的是同一条 `cupVoiceAudio` 通道，所以这中间点干杯、去摸她，会先把这组掐掉，**第二句也不再补播**（`cupVoiceSeq` 一变就作废）；反过来她说的时候你去干杯，也是她让位。开场那句招呼没说完时不开口（`welcomeGate()`），切到后台标签页也不开口。第一句播完靠 `ended` 接着放第二句，所以中间不需要 `setTimeout`，也不会和呼吸动画抢时间。设置里「空闲自语」开关关掉会**当场静音**（`idleTalking` 为真就 `cupVoiceStop()`），滑条「间隔」范围 10–180 秒、默认 30 秒。
- 点「重调」会 `cupVoiceStop()`，收回去之后不会有残留的声音。音量跟「设置 → 音量 → 语音」走，静音或派对模式都不出声。这十条在页面空闲（`requestIdleCallback`）和打开杯子菜单时预拉。
- **开场那句没说完，谁都不许开口**：`welcomeGate()` = `welcomeOn || welcomePending`，`welcomePending` 从打开页面就是 `true`，一直到 `DL_HuiLai` 真说完（`ended`）、文件出错（`error`）、或按长度兜底到点才变 `false`。跟 `welcomeOn` 的差别在两种空隙：**自动播放被浏览器拦下、还没等到第一次点按补播**，以及**文件还在下载**——这两段 `welcomeOn` 都是 `false`，但招呼确实没说完，所以单靠它挡不住。所有「人声」入口（`cornerVoice()` 摸头那几句、`playUiSound()` 拉面板与选定那两声、`playOpenSound()`、`cupVoicePlay()` 的干杯与喝酒、`cupVoiceSay()` 连延迟声都不排）都先问这一句。
  - 静音、语音音量拖到 0、派对模式这几种情况下这句招呼本来就不会播，那时 `playWelcome()` 直接把 `welcomePending` 置 `false`，不会把别人的嘴永久堵上。
  - 代价是：招呼没说完就点了干杯，这两声这一轮就**不补**（画面照常演完），要的就是「DL 优先、其余静默」。
- 想换动作：把某段的 GIF 换掉后重跑一次拼图脚本（改 `CUP_ANIM` 的 `fw/fh/cols` 和各段的 `start/durs`），或者直接改 `CUP_DRUNK_MS` 调醉酒时长。只加一段的话，把新 GIF 按同一套抠底参数（`THRESH=26 / FEATHER=0.7 / DECON_MAX=0.22 / TARGET_H=340 / GUTTER=10`、同一个并集 bbox `41,0,1083×720`）处理成 511×360 的格子，插进图集并在 `segs` 里给个 `start`，后面几段的 `start` 顺延即可。

## 四、深色模式（右上角那根拉绳）

页面右上角从顶上垂下来一根小绳，**往下拉一下**（或者直接点一下绳头那颗球）就在浅色 / 深色之间切换，第一次来默认还是以前那个浅色。

- **怎么实现的**：浅色那套颜色本来就都写在 `style.css` 顶部的 `:root` 变量里，深色只在文件末尾加了一段 `html[data-theme="dark"] { … }`，把 `--paper` `--card` `--ink` `--line` `--pink` `--plum` 这些变量换一套深色值；顺手写死的地方（两块桌面渐变、按钮底色、设置面板里的开关、提示条）各自单独覆盖一条，别的规则一行都不用动。
- **不会闪白**：`index.html` 的 `<head>` 里、样式表**之前**有一小段内联脚本，先读 `localStorage` 把 `<html data-theme>` 定下来再画页面，所以深色下刷新也不会先闪一下白。
- **记在哪**：`localStorage` 的 `mycorner.theme`（值是 `"dark"` 或 `"light"`）。想清掉就浏览器里删这条 key，或者无痕窗口打开——无痕下切照样生效，只是关掉窗口就不记得了。
- **拉绳本身**：`.cord` 是 `position: fixed` 挂在视口右上角（`right: 12px`），绳长 `--rope` 默认 58px、窄屏 42px。**点一下就拽一下**：绳子往下一沉 26px、用 720ms 慢慢弹两下回原位（`cordYankRope` / `cordYankKnob`，只有上下、没有左右摆），同时换主题并响一声「拉灯声」。顶栏右侧专门多留了 62px 内边距给它，所以不会压住 `Credits` 按钮。
- **拉灯声**：用的是 `assets/audio/cord.mp3` 这一小段开关音（原来是 Web Audio 现场合成，现在直接放文件，想换音色只要替换这个 mp3 就行）。每点一次都从头播，音量跟「音效」滑条走，总开关关掉就不响。换文件时注意保持文件名不变、体积别太大（现在这段 20KB）。
- 顺手一起处理的：`<meta name="theme-color">` 会跟着主题变（手机上地址栏颜色跟着走）；`color-scheme: dark` 让输入框、滚动条这些原生控件也用深色。

## 五、本地预览

直接双击 `index.html` 就能看，不用装任何东西。
想要「像线上一样」的本地服务器（推荐，localStorage 等行为更一致）：

```powershell
cd C:\Users\admin\Doubao\chats\2026-12-16\new-chat\my-corner
python -m http.server 8000
```

然后浏览器打开 http://localhost:8000

## 六、部署到 GitHub Pages（网页操作，3 分钟）

1. **建仓库**：登录 GitHub → 右上角 `+` → `New repository`
   - Repository name 填 `my-corner`（想叫什么填什么，最后地址会带这个名字）
   - 选 **Public**（Private 仓库开 Pages 需要付费方案）
   - 不要勾 "Add a README file"，直接 `Create repository`

2. **上传文件**：进入空仓库页面 → 点 `uploading an existing file`（或 `Add file` → `Upload files`）
   - 把 `my-corner` 文件夹里的 **`index.html`、`assets` 文件夹、`.nojekyll`** 一起拖进网页
   - 等全部列表显示出来（`assets` 会显示成 `assets/css/style.css` 这样的多行，说明文件夹结构保住了）
   - 底部点 `Commit changes`

3. **开启 Pages**：仓库 → `Settings` → 左侧 `Pages`
   - Source 选 **Deploy from a branch**
   - Branch 选 **main**，目录选 **/ (root)** → `Save`
   - 等 1–2 分钟刷新，页面顶部会出现你的地址：

   ```
   https://你的用户名.github.io/my-corner/
   ```

> 如果仓库名直接叫 `你的用户名.github.io`，地址就是 `https://你的用户名.github.io/`，更短。
> 网页上传不支持点开头的 `.nojekyll` 时跳过也行，本项目没有下划线开头的文件，不影响。

### 以后改完怎么更新

网页上重新 `Add file` → `Upload files`，拖同名文件覆盖 → Commit，等一分钟 GitHub 自动重新发布。

改完顺手做两件事：**把 `notice.txt` 的公告换成新版本**（右上角「公告」读的就是它，改 txt 不用动代码）；**重打一份 `download/jiugui-land.zip`**（里面放 `index.html`、`assets/css/style.css`、`assets/js/main.js`、`使用说明.md`、`download/README.txt`，再加四个 `.gitkeep` 占位，别把素材打进去），否则 create 按钮下到的还是旧代码。

### 装了 Git 的话（更顺手）

```bash
cd my-corner
git init
git add .
git commit -m "init"
git branch -M main
git remote add origin https://github.com/你的用户名/my-corner.git
git push -u origin main
```

## 七、想改东西改哪里

| 想改 | 位置 |
| --- | --- |
| 站名（页头 + 标签页标题） | `assets/js/main.js` → `CONFIG.siteName` |
| 开屏亮起多快 | `main.js` → `INTRO_T`（`first` 第一团什么时候点、`gap` 相邻两团隔多久、`lit` 一团亮多久） |
| 全亮后多久浮出「轻点，烧掉这张纸」 | `INTRO_T.hold`（现在 480ms） |
| 烧穿纸多快 | `INTRO_T.burn`（现在 1400ms）；没点的话等多久自己烧改 `initIntro()` 里的 `WAIT_MS`（现在 8000ms） |
| 点火声多响 | `sfxIgnite()` 里 `exponentialRampToValueAtTime(0.42, …)` 是那声「呼」，`sfxBurn()` 里的 `0.24` 是火苗底噪、`0.11` 是噼啪；**不要声音就把这几个数字都写成 `0.0001`** |
| 开屏那七团魂火 | 直接换 `assets/img/spirits/spirit-1~7.webp`（460×460 透明底，**文件名顺序就是亮起顺序**）；想加几团就改 `INTRO_SPIRIT_SRC` 数组 |
| 从哪儿开始烧 | 平时是**你点哪儿就从哪儿烧**（`onTap()` → `startBurn(tapPoint(e))`，点击的屏幕坐标会按 `canvas` 像素尺寸换算）；没人点时兜底火种在 `startBurn(null)` 里的 `origin = { x: W / 2, y: H * 1.06 }`（屏幕底下正中），想改成从顶上往下烧就把这句的 `y` 写成 `-H * 0.06` |
| 烧出来的边有多毛 | `buildThreshold()` 里两组 `vnoise` 的频率和 `54` / `16` 两个振幅（数越大边越碎） |
| 关掉开屏动画 | 把 `index.html` 里 `<canvas id="introFx">` 和 `<div id="introSkip">` 删掉就行（脚本会自己发现没有 canvas 就不跑）；只想偶尔看看的话，亮起来后轻点一下就烧掉进站 |
| 主标题 `JiuGui Land`、小字副标题 | `index.html` 里 `.title` 与 `.eyebrow`（标题下面原来那段说明文字已经删掉了，跑道直接提上来贴着她） |
| 跑动速度 | `main.js` → `RUN_SPEED`（0.42 ≈ 420px/s，调小更慢），单趟时长另受 `RUN_MIN` / `RUN_MAX` 限制 |
| 同屏最多几只 | `main.js` → `MAX_RUNNERS`（默认 10，机器性能弱可以调小） |
| 随机大小范围 | `main.js` → `K_MIN` / `K_MAX`（默认 0.32–0.76，越小越迷你；特邀嘉宾的上传图会再乘 0.78） |
| 炫彩出现概率 | `main.js` → `CONFIG.rainbowChance`（0.02 = 2%，平均 50 次一只；改 0.05 就更容易见到） |
| 炫彩保底次数 | `main.js` → `CONFIG.rainbowPity`（默认 200，连点这么多下没出就必给一只） |
| Q 弹快慢 | `style.css` → `jellyRun 900ms` |
| 总是从同一边出来 | `main.js` 的 `runOnce()` 里去掉 `fromSide = -fromSide;` 这一行 |
| 舞台上方那行提示字 | `CONFIG.hintText` / `CONFIG.idleLine`（有人声在响时这行会被字幕盖住，见下一行） |
| 字幕说什么 / 加一句新台词 | `main.js` → `SUBTITLE` 表（键就是 `assets/audio/voice/` 里的文件名，值是 `{ ja, zh }`；新语音丢进 voice 目录再补一条即可，**没登记的语音不会出字幕**，不会显示错字）。现在这 26 条的日文和中文都照**官方对照表**（`Desktop\网站\unpacked\audio\voice-中文名对照.csv`，原作者写的台词 + 官方中文）抄的，别自己另译 |
| 字幕长什么样 / 摆哪 | `style.css` → `.stage__sub`（位置，`top: 27%` 和提示字同一处）、`.stage__sub.is-on`（出现用的透明度过渡，现在 0.18 秒）、`.stage__sub-ja`（日文：21px/800）、`.stage__sub-zh`（中文：13.5px/700）；手机上那三条在 `@media (max-width:760px)` 里 |
| 说完字幕停留多久 | `main.js` → `SUBTITLE_HOLD`（700 毫秒，声音停后再挂这么久才淡出） |
| 摸头左右摆多大 | `style.css` → `@keyframes gloveRoll` 里的 `translateX` 百分比（±14%；想更大就加到 ±20%，别超过 ±25%，手会滑出她脑袋） |
| 摸头时说的话 | `CONFIG.petLines`（普通）/ `CONFIG.rainbowPetLines`（炫彩） |
| 摸头的手感 | `style.css` → `@keyframes petSquish` 的三个 `scale` 数值 + `petSquish 340ms` |
| 摸头撒几颗星星 | `main.js` → `petRunner()` 里的 `burst(8, 0.8, …)`，8 是颗数 |
| 手套大小 / 落在哪 | `style.css` → `.glove`（跑道上的：`width: 40%` / `bottom: 50%` / `margin-left: -12%`，都是角色盒子的百分比，手套不镜像）；`.corner-glove`（右下角的：平时 `width: 0.40` / `bottom: 0.60` / `right: 0.22`，变身后 0.50 / 0.72 / 0.27，全按 `--corner-w` 换算，`rotate(-16deg)` 是倾角） |
| 她压在桌沿上的高度 | 平时 `.corner-gif` 是 `bottom: 0`（桌沿本身就压住她的下身）；变身后才用 `body.is-party .corner-gif` 的 `bottom: calc(var(--ledge) - 3px - var(--corner-w) * 0.12)`（这是 1.15 倍盒子下「脚底刚过桌沿上沿、整个人不被挡住」的值，改宽度时要按比例跟着换算；数越大沉得越深） |
| 手套拍动快慢 | `style.css` → `glovePress 720ms`（整只手落/起）和 `gloveRoll 720ms`（手指碾动），两处要一致；对应 `main.js` 的 `PET_LOOP = 720` |
| 被摸时她弹多少 | 跑道上的 `@keyframes petSquish` 的 scale 数值；右下角的 `@keyframes cornerPet`（横向最深 `scaleX 1.078`、竖向最深 `scaleY 0.93` 不能再小，详见上面「被摸的她也 Q 弹」），注意桌沿 `.desk-edge` 不能加进去 |
| 背景音乐 | 换歌就改 `main.js` 的 `BGM_LIST`（文件放 `assets/audio/bgm/`）；音量用页面里「设置 → 音量 → 音乐」那条滑条（默认 45%，`BGM_VOLUME` 只是同一个默认值） |
| 语音 / 音效音量 | 「设置 → 音量」里的另外两条滑条（默认都是 100%，见下） |
| 干杯那套动作的快慢 | 每段时长在 `main.js` → `CUP_ANIM.segs` 的 `durs`（毫秒，按图集顺序）；醉酒态固定演多久改 `CUP_DRUNK_MS`（现在 3000） |
| 醉完笑多久、眨多久 | `CUP_ANIM.segs.a05.durs`（现在 3 帧共 1000 毫秒）和 `segs.blinkIn.durs`（现在 2 帧共 220 毫秒）；想让她笑更久就给 `a05` 多补几帧；待机里那一下眨眼的快慢改 `segs.blink.durs`（现在 4 帧共 330 毫秒） |
| 待机眨眼多勤 | `CUP_BLINK_FIRST`（刚进待机多久眨第一下，现在 8–14 秒）和 `CUP_BLINK_GAP`（之后每次隔多久，现在 6–12 秒），都是 `[最少, 最多]` 的毫秒区间 |
| 站着时她的位置 / 大小 | `style.css` → `.corner-anim` 的 `width`（`--corner-w * 1.95`，调大她就大）/ `right`（`- var(--corner-w) * 0.25` 是往右探出屏幕，想收回来越小越好，改成正数就往里挪）/ `bottom`（`--ledge * 0.2`，数越大她露出来越多） |
| 杯子菜单的位置 | `style.css` → `.cup-menu` 的 `right`（比杯子多 6px，跟着杯子一起往左）和 `bottom`（挂在杯口上方 `--ledge * 0.86 + --corner-w * 0.22 + 8px`） |
| 杯子左右位置 | `style.css` → `.desk-cup` 的 `right` 末尾那个 `+ 5px`（加大就更往左），`--corner-w * 0.99` 是它跟柜台边的基本关系，别动；`z-index: 6` 决定它压在她和桌沿上面 |
| 三路音量的默认值 | `main.js` 的 `defaultState`（`voice` / `bgm` / `fx`，都是 0–1；只影响第一次打开，之后跟着 `mycorner.state.v1` 里存的值走） |
| 拉灯声音 | 直接换 `assets/audio/cord.mp3`（文件路径写在 `main.js` 的 `const cordAudio = new Audio("assets/audio/cord.mp3")`，`playCordSound()` 只负责从头播一次并套「音效」音量） |
| 谁触发全场 Q 弹 | `main.js` → `BGM_PARTY`（默认第八首 Friends' Wine） |
| 特邀嘉宾那一声 | 换 `assets/audio/guest.mp3` 就行（路径在 `main.js` 的 `SOUND_SRC.guest`）；它和普通那只一样可重叠 |
| 右下角被她摸时说什么 | `main.js` → `PS_LIST`（语音，五条路径 `ps1–5`）；冷场时间改 `PS_COOLDOWN`（3000 毫秒）。这几句也会出字幕，词在 `SUBTITLE` 表里 |
| 举杯 / 喝酒时喊什么 | `main.js` → `CUP_VOICE.cheers` / `CUP_VOICE.drink`（文件放 `assets/audio/voice/`，数组里有几条就随机几条，不会连着抽同一句） |
| 喝酒那声晚多久喊 | `main.js` → `CUP_VOICE_DELAY_DRINK`（1000 毫秒，填 0 就是进喝酒段立刻喊） |
| 空闲多久自己说一句 | 「设置 → 空闲自语 → 间隔」滑条（10–180 秒），值存在 `state.idleGap`；滑完会立刻按新间隔重新数 |
| 关掉空闲自语 | 「设置 → 空闲自语」开关（`state.idleVoice`）；关掉会先把她正在说的那句掐掉 |
| 空闲自语说什么 | `main.js` → `IDLE_VOICE_GROUPS`（三组，每组两句话连着说），音频放 `assets/audio/voice/` |
| 站着那只被摸时的手套 | `style.css` → `body.is-cup-standing .corner-glove` 的 `bottom`（`--corner-w * 0.9`，数越大手越高）、`right`（`0.25`，数越大手越往左）、`width`（`0.42`）、倾角 `rotate(-20deg)`（负值是逆时针） |
| 站着被摸：愣多久才笑 | `main.js` → `CUP_PET_LAG`（现在 1200 毫秒）；两个表情就是 `assets/img/cup-pet-14.webp`（愣住）和 `cup-pet-15.webp`（笑），换文件即换神情 |
| 右下角手套高低 / 左右 | `style.css` → `.corner-glove` 的 `bottom: calc(var(--corner-w) * 0.60)`（数越小手越低；变身后是 0.72）和 `right: calc(max(8px, env(safe-area-inset-right)) + var(--corner-w) * 0.27)`（数越大手越往左）；同一处的 `transform: rotate(-16deg)` 是她那只手的倾角（负值是逆时针） |
| 右下角被摸的节奏 | `style.css` → `cornerPet 720ms`（要和 `glovePress` 的 720ms、`main.js` 的 `PET_LOOP = 720` 一致）+ 松手的 `cornerSettle 320ms` |
| 页脚那句二创声明 | `index.html` 的 `.footer__notice`（文案在里面，行宽/行高在 `style.css`） |
| 特邀嘉宾的入口按钮 | `index.html` 的 `#guestBtn`（文字在 `#guestLabel`，`.cta--guest` 管样式） |
| 上传图的大小 | `main.js` 的 `spawnRun()` 里 `opts.src ? 0.78 : 1`，调这个系数 |
| 点一下最短摸多久 | `main.js` → `PET_MIN`（460ms，快速点一下也能看见她弹一次） |
| 右下角小动画大小 | `style.css` → `.corner-gif` 的 `width: var(--corner-w)`（`:root` 里 `--corner-w: clamp(104px, 13vw, 176px)`，只影响她自己，桌沿不会跟着变）；变身后是 `* 1.15` |
| 右下角换图间隔 | 现在只有一套素材，不换图了；`main.js` 的 `CORNER_FRAMES` 加回多套才会恢复随机 |
| 被摸时换成哪张姿态 | `main.js` → `CORNER_PET`（现在和 `CORNER_IDLE` 是同一套，只叠手套和压扁） |
| 按钮左边的小图标 | `index.html` 里 `.cta__spark` 那个 `<img>`（图是 `assets/img/achievement.png`，72×72 干杯像素图；尺寸在 `style.css` 的 `.cta__spark`） |
| 右下角播放速度 | `style.css` → `.corner-gif` 的 `animation: cornerPlay 830ms steps(20)`（21 帧）；变身后是 `990ms steps(23)`（24 帧） |
| 底部桌沿粗细 | `style.css` → `:root` 的 `--ledge: calc(var(--corner-w) * 0.23)`（0.23 就是她被遮住的比例，改大改小会让她坐得更深/更浅） |
| 礼花关卡（现在是每 100 次） | `CONFIG.goalStep` |
| 角色大小 | `style.css` 里 `.stage` 的 `--imgw`（横栏粗细会跟着换算） |
| 横栏颜色 | `style.css` 里 `.shelf` 的 `background` 渐变 |
| 深色模式的配色 | `style.css` 末尾 `html[data-theme="dark"]` 那一段（先换 `:root` 那套变量，再单独盖掉几处写死的颜色） |
| 拉绳长短 / 位置 | `style.css` 的 `.cord`（`--rope` 绳长默认 58px、窄屏 42px；`right: 12px`）；拽的那一下在 `@keyframes cordYankRope` / `cordYankKnob`（14% 处是拉到底，往下 26px；整段 720ms） |
| 默认浅色还是深色 | `index.html` head 里那段内联脚本（现在默认浅色，拉过一次后记进 `localStorage` 的 `mycorner.theme`） |
| 配色 | `assets/css/style.css` 顶部 `:root` 的 `--pink` `--plum` 等 |
| 角色图片 | 换掉 `assets/img/character.png`，文件名不变即可（裁到内容边界，见第二节） |

## 八、加新功能（这就是「后续添加」的入口）

页面现在只有：页头 → 舞台（横栏 + 跑动 + 摸头）→ 按钮 → 页脚。统计卡、「关于这个站」、「接下来可以加什么」三块已经整块删掉了，舞台下面很干净，新功能直接往这空白处加。

加东西的两种方式：

1. **纯 HTML**：在 `index.html` 的 `.cta-row` 和 `<footer>` 之间插一段 `<section>`，样式跟着 `style.css` 里现有的卡片写法（`background: #fff; border-radius: 18px; box-shadow: …`）走，风格就不会跑偏。

2. **接着 `main.js` 写逻辑**，已经导出了一个全局对象方便调用：

   ```js
   MyCorner.pop();                        // 代码里触发一次「戳」（等同点「干杯」）
   MyCorner.run();                        // 直接放一只出来跑
   MyCorner.speak("自定义台词");           // 让场上最新那只说一句
   MyCorner.burst(30, 1.5);               // 放一堆粒子
   MyCorner.state.count                   // 当前次数
   MyCorner.CONFIG.lines.push("新台词");   // 动态加台词
   ```

3. 数据会自动存进 `localStorage`（键名 `mycorner.state.v1`），加新状态时记得在 `defaultState` 里补默认值。

4. 想加「收集图鉴」「成就」「BGM 开关」这类东西，最省事的做法是：在 `main.js` 里新开一个 `CONFIG.xxx` 配置 + 一个 `renderXxx()` 函数，然后在 `init()` 里调一次——跟原来统计卡的做法一样，只是那几块已经被删了，需要时照着备份（`backup/index.full.html`）恢复即可。

## 九、小提示

- 页面已适配手机，点击区域够大，`prefers-reduced-motion` 下会自动关掉动画。
- 音效是 `assets/audio/` 下的两个 mp3：普通出的是 `common.mp3`，抽到炫彩才放 `special.mp3`。想换成自己的，直接把两个文件同名替换即可，不用改代码。
- 播放规则：普通音效每次点击都复制一份独立播放，**可以互相重叠**（连点就是好几声叠着响）；一旦抽到炫彩，`special.mp3` 会立刻把正在响的全部掐掉、从头上播放（上一条没放完也不等，直接重来），在它放完之前（时长以文件本身为准）后续点击不出声，等 `ended` 之后才恢复。所以炫彩那一声永远是完整的、听得清的。派对模式（见上面第八首那段）里所有音效都会被屏蔽，只留 BGM。
- 分享到微信 / QQ 想显示图片，把 `index.html` 里 `og:image` 改成线上完整地址即可（现在指向 `assets/img/character.png`，之前在指一个不存在的 `character.gif`，分享卡片是空的）。

## 十、性能瘦身（体积 / 首屏 / 解码，改了什么）

整站从 **23.96MB 降到 7.0MB**（加上后来新增的第八、第九首完整版是 11.3MB，那两首只在轮到它时才下载）。现在的策略是**进站就开始预热**：开屏那十几秒里按低优先级把除 BGM 外的 29 张图和全部音效排进队列，实测首屏 63 个请求 / 7,318KB（图片 29 个 / 4,253KB），开屏演完素材基本都在本地了，进站之后点起来不再等第一次下载。全部是无损或听感/观感无损的处理，页面样子一个像素没变。

| 项目 | 之前 | 之后 | 做法 |
| --- | --- | --- | --- |
| 背景音乐（前 7 首） | 21.9MB（16bit wav，3MB 一首） | 5.9MB（96kbps 单声道 mp3，0.88MB 一首） | 解码 wav 的 PCM → `lamejs` 编 mp3，采样率还是 22050Hz，时长 75 秒不变 |
| 背景音乐（第 8 首 Friends' Wine） | 4.3MB（192kbps 立体声原曲） | 2.2MB（96kbps 立体声 mp3，187 秒完整版） | `mpg123-decoder` 解 mp3 → `lamejs` 重编，码率减半、时长和声道都不动；靠 `preload="none"` 只在该曲被抽到时下载 |
| 背景音乐（第 9 首 Christmas） | 1.9MB（192kbps 立体声原曲） | 1.0MB（96kbps 立体声 mp3，84 秒完整版） | 同上，只在点开「圣诞」事件时下载 |
| 右下角小动画 | 原 GIF 4.6MB（带白底，不能用） | 平时 A/B/C 共 6 张 1.73MB（滚动到首屏后按需加载）+ 变身的 `corner-c07.png` 141KB（只在切到派对时请求） | 从 GIF 逐帧抠底、裁窗口、缩到 384×345 再拼行，`sharp` 无损压 |
| 旧 A/B/C 序列图 | 1.73MB | 0.44MB | 用 `sharp` 按 `compressionLevel 9` 无损重压 PNG（已不被引用，留在仓库里备查） |
| 手套 / 角色图 | 260KB | 112KB | 同上，无损重压 |
| 首屏图片请求 | 一次性预取 5 套序列图（1.9MB） | 进站就开始按低优先级把 29 张图、除 BGM 外全部音频排进队列，开屏那十几秒顺手拉完 | `main.js` 顶部的 `WARM_IMAGES` + `warmAssets()`：`new Image()` / `decoding="async"` 排队，不和开屏抢带宽；清单里的 `?v=` 必须和 CSS/JS 实际引用的逐字一致，否则同一张图会按两个 URL 各下一遍 |
| 角色图 | 在 `<template>` 里，第一次点才开始下载 | `index.html` 里 `<link rel="preload" as="image">` | 模板内容浏览器不会预加载，第一次点会空等一个 RTT |
| 干杯站起来那套 | 五个原 GIF 合计约 11MB（1280×720 白底） | `cup-anim.webp` **1.23MB**（53 帧 6132×1800，每格 511×360，同尺寸 PNG 要 9MB 上下） | Pillow 逐帧解码 → 连通域抠白底 + 羽化去白边 → 相邻重复帧合并（243 → 53 帧）→ 五段并集包围盒 → 缩到 340 高、上下各留 10px 透明间隔拼网格；只在鼠标移到杯子或打开菜单时才请求 |
| 站着被摸的两张 | 两个原 GIF 各约 1.8MB | `cup-pet-14.webp` / `cup-pet-15.webp` 各 **160KB**（6 帧动图，单格 511×360） | 同一套抠白底参数 + **同一份并集包围盒**（41, 0, 1083×720）裁切缩放，所以和主图集逐像素对齐；相邻重复帧合并后各只剩 6 帧 |
| 开屏那七团魂火 | 原作 Item 图每张 1080×1080、约 300KB，七张 2.1MB | `assets/img/spirits/spirit-1~7.webp` **共约 107KB**（各 460×460 透明底 WebP q90，14~17KB 一张） | 画在屏幕上每个也就 150px 上下，1080 是白给的；Pillow `LANCZOS` 缩到 460 再存 WebP，暗部渐变没糊 |
| 脚本 | `<script src>` 阻塞解析 | `<script ... defer>` | 脚本本来就在 `</body>` 前，`defer` 更明确 |
| 分享卡片 | `og:image` 指向不存在的 `character.gif` | 指向 `character.png` | 顺手修了个 404 |

**以后再往里加素材，照这个标准来**：

- 音频**不要放 wav**。单声道 22.05–44.1kHz、64–96kbps 的 mp3 / m4a 足够做背景音乐，体积差 5–6 倍。想自己转：`ffmpeg -i in.wav -ac 1 -ar 22050 -b:a 64k out.mp3`。
- PNG **存之前先过一遍压缩**。同一张图用不同压缩级别存，体积能差 5–8 倍（本项目那 6 张序列图就是从 1.73MB 压到 0.44MB，一个像素都没动）。命令行：`npx sharp-cli -i in.png -o out.png --compressionLevel 9`，或者任何 pngquant / oxipng / Squoosh（选 lossless）。
- 大图别用「一次性全预取」。先取马上要显示的那张，其余的放到 `requestIdleCallback` 里。
- 序列图是「一行 N 帧」的大长条，解码后非常吃内存（7392×365 一张就要约 10MB 显存/内存），**帧数能少则少、尺寸按实际显示尺寸的 1–2 倍来**，别按原 GIF 的 1280×720 直接拼。
- 动画**尽量只用 `transform` / `opacity`**（能走合成层，不触发重排重绘）；`background-position` 逐帧（右下角那套）虽然要重绘，但盒子只有 176px，可以接受。
- 别给 `<audio>` 接 Web Audio（见第二节那条经验），也别在滚动/动画里读 `getBoundingClientRect()`。

## 十一、音量（语音 / 音乐 / 音效）

设置面板里「声音」是总开关，下面三条滑条各管一路，互不影响：

| 滑条 | 管什么 | 默认 | 代码里的名字 |
| --- | --- | --- | --- |
| 语音 | 所有人声（`assets/audio/voice/` 里的 `ps1~5` / `ps6_1~8_2` / `ganbei1~5` / `yinjiu1~4` / `DL_HuiLai` / `xuanze` / `hao1~4`） | 100% | `state.voice` |
| 音乐 | 背景音乐（`assets/audio/bgm/` 里那 8 首） | 45% | `state.bgm` |
| 音效 | 出场那一声、炫彩那一声、特邀嘉宾那一声、拉灯声 | 100% | `state.fx` |

- 拉的时候是实时的：`input` 事件里直接改 `<audio>.volume`，不用关弹窗就生效（`applyVolumes()` 会把三条一起推到所有正在响的声音上）。
- 存哪儿：还是 `localStorage` 的 `mycorner.state.v1`，和计数、开关放一起，值是 0–1 的小数（`"voice":1,"bgm":0.45,"fx":1`）。
- 拉到 0：球会变成空心，右边写「静音」；「声音」总开关一关，整块滑条变淡并点不动，同时把正在响的音效和语音掐掉（BGM 不掐，那是它自己那个「音乐」按钮管的）。
- 派对模式（《Friends' Wine》）照旧：所有音效、语音一律让路，只留 BGM——这时候「音乐」滑条就是唯一还起作用的那条。
- 音效滑条松手时会试听一声（`change` 事件），方便找合适的音量。









