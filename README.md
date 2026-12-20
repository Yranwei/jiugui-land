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
│   │   ├── corner-a.png   # 右下角平时的小恶魔（21 帧拼一行，和 corner-b 随机轮播）
│   │   ├── corner-c07.png  # 「干杯之歌」响起时才换上来的 24 帧（每帧 384×345，透明底）
│   │   ├── corner-b.png   # 同一套的另一张
│   │   ├── corner-c.png   # 被摸头时换的托腮姿态
│   │   ├── corner-a-body.png
│   │   ├── corner-b-body.png
│   │   └── corner-c-body.png
│   └── audio/
│       ├── common.mp3     # 普通出货音效（可重叠）
│       ├── special.mp3    # 炫彩专属音效（独占，放完才恢复）
│       ├── guest.mp3      # 特邀嘉宾的专属音效
│       ├── ps1~3.mp3      # 右下角被摸头时随机说的一句（说完冷 3 秒）
│       └── bgm/           # 8 首背景音乐（前 7 首是 75 秒 / 单声道 / 22.05kHz / 96kbps，各约 0.88MB；
│                          #  08-friends-wine.mp3 是完整版原曲，约 4.3MB，只在轮到它时才下载）
├── README.md
└── .nojekyll             # 告诉 GitHub Pages 别走 Jekyll 处理
```

## 二、她是「怎么跑出屏幕的」（重要）

角色是一张「只露头」的透明 PNG，页面运行时她其实是沿着一条贯穿整个窗口的横栏平移：

1. **横栏是 CSS 画的**（`.shelf`），宽 `100vw`、用 `left: 50%; margin-left: -50vw` 拉到窗口边缘，所以视觉上是一条从屏幕最左贯穿到最右的台沿。颜色取自她原先那张图里的横栏：主体 `#844a7b`、描边 `#39162a`、顶部高光 `#b07aa0`。
2. **跑道同样铺满窗口**（`.runway`，`width: 100vw`），角色 `.runner` 绝对定位在跑道中轴，初始位置就是「屏幕外」，所以页面加载时看不见她。
3. **点一下**：从 `<template id="runnerTpl">` 克隆一只，JS 算出「完全跑到屏幕外」需要的位移 `= 跑道一半 + 角色一半 + 12`，把她从这一侧屏幕外送到另一侧屏幕外，同时把 `--dur` 按速度算好（`RUN_SPEED = 0.42px/ms ≈ 420px/s`，单趟限制在 2s–6.8s 之间）。
4. **同时好多只**：每次点击都是新建一份节点，互不影响，同屏最多 `MAX_RUNNERS = 10` 只；每只大小随机（`--k` 在 `K_MIN`–`K_MAX` = 0.42–0.76 倍之间，上限就是 `--imgw` 的原始尺寸，再大会顶出舞台；特邀嘉宾的上传图再乘 0.78，因为照片多半比她的头大一圈）、速度随机浮动 ±30%、起跑延迟 0–320ms，所以连点也不会完全叠在一起。跑完 `animationend` 直接把自己从 DOM 里删掉，不会越积越多。
5. **跑动感**：外层 `.runner` 走 `translateX` 横穿，内层 `.bob` 叠加 `jellyRun` 挤压拉伸（按正弦曲线一伸一缩，`transform-origin` 在脚底，900ms 一轮、匀速不减速，所以不会一顿一顿）；图片本身用 `scaleX(var(--flip))` 处理朝向，素材朝左，往右跑时镜像。
6. **台词已经整块下线，那个位置现在是节奏条**：舞台中间原来打台词的那块（`#stageSay`、`.stage__say`、`STAGE_SAY_MS`、`stageSay()`、`is-muted` 那一套）全部删掉了，`speakOn()` / `speak()` 留成空函数只为不动 `spawnRun()` / `petRunner()` 里那一堆调用点——所以现在她出场、被摸都**不出字**，只出声。中间那排跟着音乐跳的柱子现在是**真实频谱 + Canvas 优化版**，细节见下面「舞台中间那块」。
7. 每次点击方向左右交替（`fromSide` 取反），所以下一只会从另一侧冲过来。
8. **炫彩款**：每只出场时按 `CONFIG.rainbowChance`（默认 0.02，即 2% ≈ 平均 50 次一只）掷一次骰子，中了就加上 `.runner--rainbow`：多一层旋转的彩虹光晕（`.bob::before` 的 conic-gradient，3 秒转一圈）+ 图片本身 `hue-rotate` 色相流转（1.6 秒走完一圈色环，比原来的 3 秒快一档），还会说它自己那组台词、撒一把星星。另外有保底：连续 `CONFIG.rainbowPity`（默认 200）次没抽到，下一次必定给一只，避免运气背的时候点一整晚都见不到。

9. **摸头**：她跑出来的时候，鼠标点她身上就算摸头——她整体被按扁再弹回来（`petSquish`，一次 340ms）、脑袋上撒几颗星星、说一句专属台词（`CONFIG.petLines`，炫彩款用 `CONFIG.rainbowPetLines`），同时一只灰紫色的手套从上方落下来在她头上摸。**按住她才摸**：按住不放就一直摸（每 720ms 按下来一次，她也跟着一下一下地 Q 弹），手松开就停；轻点一下也算摸了一下（最短 460ms）。点她**不会**再冒新的一只（事件被 `stopPropagation` 拦住），想叫新的就点空白处或按钮。

### 舞台中间那块：跟着音乐跳的节奏条（真实频谱 + Canvas 优化版）

这块位置换过几次：

1. 最早是打台词的（`#stageSay` / `.stage__say` / `STAGE_SAY_MS` / `stageSay()`），后来整块删掉，`speakOn()` / `speak()` 留成空函数只为不动 `spawnRun()` / `petRunner()` 那些调用点。
2. 接着换成一排跟着背景音乐打拍子的柱子（40 个 DOM 节点每帧改 `--v` 变量，96 BPM 假时钟）。
3. 现在用**真实音频频谱 + 单张 `<canvas>`** 重新做回来了（`#stageViz` / `.stage__viz`，设置里「节奏动画」开关也回来了）。观感（粉色渐变圆角柱、位置、高度、待机呼吸波）和原来一致，但内容是真的跟着音乐起伏，不是固定 BPM 假动画：
   - **离线分析真频谱**：正在响的那首 mp3 会再 `fetch` 一份（`cache: "force-cache"`，通常直接命中 HTTP 缓存），用 `OfflineAudioContext.decodeAudioData()` 统一按 22.05kHz 解码，再在 `vizAnalyzeTrack()` 里做 1024 点 FFT：每秒 30 帧、40 条对数频段（55Hz → min(16kHz, 奈奎斯特×0.92)），每根柱按自己在整首歌里的 p12~p96 归一化，再做一次快起慢落平滑，最后压成 `Uint8Array` 缓存（75 秒约 90KB，3 分钟约 225KB），解码后的 `AudioBuffer` 用完即弃。
   - **不卡页面**：分析每算 24 帧通过 `MessageChannel` 让一次主线程（最长那首 08 约 3 分钟，分析约 0.6 秒，分析期间最大帧间隔 ~17ms）；`AbortController` 会在切歌时中止上一首还没算完的分析，只分析真正在响的那首。离线解码用的是独立的 `OfflineAudioContext`，**不接 `createMediaElementSource`，完全不碰 `<audio>` 的出声链路**。
   - **播放时零 FFT**：`vizStep()` 只按 `bgmAudio.currentTime × 30` 查表、相邻两帧线性插值到 60fps，所以真正跟着当前歌曲的鼓点/频谱起伏，运行期没有频谱计算。
   - **Canvas 2D 绘制**：渐变圆角柱（顶部圆角）由 `vizBuildSprite()` 预渲染成 128 档高度的图集，每帧 `vizPaint()` 里只做 40 次 1:1 `drawImage`，没有缩放、没有 40 个 DOM 节点逐帧改 CSS 变量导致的样式重算和合成层；尺寸变化才通过 `ResizeObserver` / `resize` 重建画布，最高 2 倍分辨率（`VIZ_DPR_MAX`），不在每帧读布局。
   - **待机与降级**：没放歌 / 暂停 / 当前歌还在分析的几百毫秒里，恢复原来那条 `VIZ_IDLE` 轻呼吸波，60fps 一直在动；放歌时切到真实频谱。系统「减少动态效果」时只画一帧静态；设置里的「节奏动画」（`state.viz`）关掉会隐藏画布并停掉 rAF。
   - 浅色/深色主题各有对应柱色（`VIZ_THEME`），拉灯换主题时会通过 `vizRefreshTheme()` 重画图集。
   - 之前那个 `?viz=demo` 假动画预览已经删掉，现在没有假频谱模式了。

**留一条经验**（以后再加任何"跟着音乐动"的东西都先读这段）：第一版是用 Web Audio 的 `AnalyserNode` 读真频谱，结果一开音乐就没声音、页面还卡住——`createMediaElementSource()` 会把 `<audio>` 整个拽进 `AudioContext`，只要上下文不是 running（自动播放策略、设备切换、切后台都会），整条音频就静音，上下文和播放器抢时钟时还会拖住主线程。**播放链路保持一个裸 `<audio>` 元素，不要接 `createMediaElementSource`；要做真频谱就单独 `fetch` + `OfflineAudioContext.decodeAudioData()` 离线分析。**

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
- 音源是 `assets/audio/bgm/` 里的 **8 首**（`01-welcome-shot` … `07-damnation` + `08-friends-wine`），点开时从第一首开始，**正序**放：01 → 02 → … → 08 → 回到 01（`bgmPickIndex()` 就是 `(bgmIdx + 1) % BGM_LIST.length`，`ended` 里接 `bgmPlayNext()`），不随机跳、也不是单曲循环；「换歌」按钮同样往后接一首。清单在 `main.js` 顶部的 `BGM_LIST`，加文件、改顺序都只改这个数组。
- **原曲是 48kHz / 24bit / 双声道的 wav，一首 20–40MB，直接塞进仓库给 GitHub Pages 太重了**。所以前七首放的是裁过的小版本：每首取一段 75 秒（从 12% 处开始，避开前奏）、混成单声道、降到 22050Hz，再编成 **96kbps 的 mp3**，一首 0.88MB 左右、七首合计约 5.9MB。两端各有 1.2 秒淡入淡出，切歌不炸耳朵。**第八首 `08-friends-wine.mp3` 是完整版原曲**（约 3 分钟、4.3MB、没再压），因为体积明显大，它只有在被抽到时才下载（`preload="none"`），不影响首屏。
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
- **被摸的时候只有语音，屏幕上不出字**：按住她（每次新的 `pointerdown`）会从 `assets/audio/ps1~3.mp3` 里随机挑一条播，规则是「一次只说一句」——正在说的时候再摸不会打断、也不会叠第二条；这一条完整放完（`ended`）之后再冷 3 秒才允许下一次触发，所以狂点也不会变成机关枪。随机时会避开上一句（`psPick()`），不会连着说同一句。三条语音时长分别是 3.37 / 1.93 / 1.91 秒（第一条比 3 秒冷场长一点，所以说完立刻再摸是允许的）。想加第四条就往 `PS_LIST` 里加路径，想改冷场时间改 `PS_COOLDOWN`（现在 3000 毫秒），想调小声音就用「设置 → 音量 → 语音」，想彻底关掉就取消「设置 → 声音」总开关，或者把 `PS_LIST` 清空。
- **她不出字幕**：原先那块「贴在她背后飘一句话」的 `#cornerSay` 已经整块删掉了（连同 `CONFIG.cornerLines`、`CORNER_SAY_MS`、`el.cornerSay` 一起），右下角按住她只出声、不显示任何文字。跑道上那只现在也一个字都不打了（原先打台词的位置现在是空的）。
- **底下那条桌沿**（`.desk-edge`）是 `position: fixed`、铺满整宽挂在视口底部的一条渐变条（`z-index: 5`，压在 `#cornerGif` z4 上面），所以她的下半身被压在后面——看起来就是站着/扒着桌边，不会浮空。页脚也留了同高的下内边距，滚到底不会被盖住。
- **桌沿高度不是写死的，是从她的大小算出来的**：`:root` 里先定 `--corner-w: clamp(104px, 13vw, 176px)`，再让 `--ledge: calc(var(--corner-w) * 0.23)`。这样她在任何窗口尺寸、任何浏览器缩放下「被桌沿挡住多少」都是同一个比例。想让她被挡得更深/更浅，只改 `0.23` 这个倍数。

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
| 主标题 `JiuGui Land`、小字副标题 | `index.html` 里 `.title` 与 `.eyebrow`（标题下面原来那段说明文字已经删掉了，跑道直接提上来贴着她） |
| 跑动速度 | `main.js` → `RUN_SPEED`（0.42 ≈ 420px/s，调小更慢），单趟时长另受 `RUN_MIN` / `RUN_MAX` 限制 |
| 同屏最多几只 | `main.js` → `MAX_RUNNERS`（默认 10，机器性能弱可以调小） |
| 随机大小范围 | `main.js` → `K_MIN` / `K_MAX`（默认 0.32–0.76，越小越迷你；特邀嘉宾的上传图会再乘 0.78） |
| 炫彩出现概率 | `main.js` → `CONFIG.rainbowChance`（0.02 = 2%，平均 50 次一只；改 0.05 就更容易见到） |
| 炫彩保底次数 | `main.js` → `CONFIG.rainbowPity`（默认 200，连点这么多下没出就必给一只） |
| Q 弹快慢 | `style.css` → `jellyRun 900ms` |
| 总是从同一边出来 | `main.js` 的 `runOnce()` 里去掉 `fromSide = -fromSide;` 这一行 |
| 舞台上方那行提示字 | `CONFIG.hintText` / `CONFIG.idleLine`（台词已经整块下线，`speakOn()` 现在是空函数） |
| 节奏条柱子数量 / 分析参数 | `main.js` → `VIZ_BARS`（默认 40）、`VIZ_ANALYSIS_FPS`（30）、`VIZ_FFT_SIZE`（1024）、`VIZ_BAND_LOW` / `VIZ_BAND_HIGH`（55 / 16000）；设置里的「节奏动画」开关管 `state.viz` |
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
| 三路音量的默认值 | `main.js` 的 `defaultState`（`voice` / `bgm` / `fx`，都是 0–1；只影响第一次打开，之后跟着 `mycorner.state.v1` 里存的值走） |
| 拉灯声音 | 直接换 `assets/audio/cord.mp3`（文件路径写在 `main.js` 的 `const cordAudio = new Audio("assets/audio/cord.mp3")`，`playCordSound()` 只负责从头播一次并套「音效」音量） |
| 谁触发全场 Q 弹 | `main.js` → `BGM_PARTY`（默认第八首 Friends' Wine） |
| 特邀嘉宾那一声 | 换 `assets/audio/guest.mp3` 就行（路径在 `main.js` 的 `SOUND_SRC.guest`）；它和普通那只一样可重叠 |
| 右下角被她摸时说什么 | `main.js` → `PS_LIST`（语音，三条路径）；冷场时间改 `PS_COOLDOWN`（3000 毫秒）。右下角不出字幕，所以她只出声 |
| 右下角手套高低 / 左右 | `style.css` → `.corner-glove` 的 `bottom: calc(var(--corner-w) * 0.60)`（数越小手越低；变身后是 0.72）和 `right: calc(max(8px, env(safe-area-inset-right)) + var(--corner-w) * 0.27)`（数越大手越往左）；同一处的 `transform: rotate(-16deg)` 是她那只手的倾角（负值是逆时针） |
| 右下角被摸的节奏 | `style.css` → `cornerPet 720ms`（要和 `glovePress` 的 720ms、`main.js` 的 `PET_LOOP = 720` 一致）+ 松手的 `cornerSettle 320ms` |
| 页脚那句二创声明 | `index.html` 的 `.footer__notice`（文案在里面，行宽/行高在 `style.css`） |
| 特邀嘉宾的入口按钮 | `index.html` 的 `#guestBtn`（文字在 `#guestLabel`，`.cta--guest` 管样式） |
| 上传图的大小 | `main.js` 的 `spawnRun()` 里 `opts.src ? 0.78 : 1`，调这个系数 |
| 点一下最短摸多久 | `main.js` → `PET_MIN`（460ms，快速点一下也能看见她弹一次） |
| 右下角小动画大小 | `style.css` → `.corner-gif` 的 `width: var(--corner-w)`（`:root` 里 `--corner-w: clamp(104px, 13vw, 176px)`，桌沿高度会跟着它走）；变身后是 `* 1.15` |
| 右下角换图间隔 | 现在只有一套素材，不换图了；`main.js` 的 `CORNER_FRAMES` 加回多套才会恢复随机 |
| 被摸时换成哪张姿态 | `main.js` → `CORNER_PET`（现在和 `CORNER_IDLE` 是同一套，只叠手套和压扁） |
| 按钮左边的小图标 | `index.html` 里 `.cta__spark` 那个 `<img>`（图是 `assets/img/achievement.png`，72×72 干杯像素图；尺寸在 `style.css` 的 `.cta__spark`） |
| 右下角播放速度 | `style.css` → `.corner-gif` 的 `animation: cornerPlay 830ms steps(20)`（21 帧）；变身后是 `990ms steps(23)`（24 帧） |
| 底部桌沿粗细 | `style.css` → `:root` 的 `--ledge: calc(var(--corner-w) * 0.23)`（改倍数即可，0.23 ≈ 挡住她身高的 22%） |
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

整站从 **23.96MB 降到 7.0MB**（加上后来新增的第八首完整版是 11.3MB，但那首只在轮到它时才下载），首屏要拉的东西从约 2.1MB 降到 **约 260KB**。全部是无损或听感/观感无损的处理，页面样子一个像素没变。

| 项目 | 之前 | 之后 | 做法 |
| --- | --- | --- | --- |
| 背景音乐（前 7 首） | 21.9MB（16bit wav，3MB 一首） | 5.9MB（96kbps 单声道 mp3，0.88MB 一首） | 解码 wav 的 PCM → `lamejs` 编 mp3，采样率还是 22050Hz，时长 75 秒不变 |
| 背景音乐（第 8 首 Friends' Wine） | 4.3MB 原曲 | 4.3MB 原样 | 本机没有能解 mp3 的编码器（`lamejs` 只能编不能解），压不了；靠 `preload="none"` 只在该曲被抽到时下载 |
| 右下角小动画 | 原 GIF 4.6MB（带白底，不能用） | 平时 A/B/C 共 6 张 1.73MB（滚动到首屏后按需加载）+ 变身的 `corner-c07.png` 141KB（只在切到派对时请求） | 从 GIF 逐帧抠底、裁窗口、缩到 384×345 再拼行，`sharp` 无损压 |
| 旧 A/B/C 序列图 | 1.73MB | 0.44MB | 用 `sharp` 按 `compressionLevel 9` 无损重压 PNG（已不被引用，留在仓库里备查） |
| 手套 / 角色图 | 260KB | 112KB | 同上，无损重压 |
| 首屏图片请求 | 一次性预取 5 套序列图（1.9MB） | 先取当前这一套，其余等 `requestIdleCallback` 空闲再取 | `startCorner()` 拆成 warm(当前套) + idle(其余) |
| 角色图 | 在 `<template>` 里，第一次点才开始下载 | `index.html` 里 `<link rel="preload" as="image">` | 模板内容浏览器不会预加载，第一次点会空等一个 RTT |
| 脚本 | `<script src>` 阻塞解析 | `<script ... defer>` | 脚本本来就在 `</body>` 前，`defer` 更明确 |
| 分享卡片 | `og:image` 指向不存在的 `character.gif` | 指向 `character.png` | 顺手修了个 404 |

**以后再往里加素材，照这个标准来**：

- 音频**不要放 wav**。单声道 22.05–44.1kHz、64–96kbps 的 mp3 / m4a 足够做背景音乐，体积差 5–6 倍。想自己转：`ffmpeg -i in.wav -ac 1 -ar 22050 -b:a 64k out.mp3`。
- PNG **存之前先过一遍压缩**。同一张图用不同压缩级别存，体积能差 5–8 倍（本项目那 6 张序列图就是从 1.73MB 压到 0.44MB，一个像素都没动）。命令行：`npx sharp-cli -i in.png -o out.png --compressionLevel 9`，或者任何 pngquant / oxipng / Squoosh（选 lossless）。
- 大图别用「一次性全预取」。先取马上要显示的那张，其余的放到 `requestIdleCallback` 里。
- 序列图是「一行 N 帧」的大长条，解码后非常吃内存（7392×365 一张就要约 10MB 显存/内存），**帧数能少则少、尺寸按实际显示尺寸的 1–2 倍来**，别按原 GIF 的 1280×720 直接拼。
- 动画**尽量只用 `transform` / `opacity`**（能走合成层，不触发重排重绘）；`background-position` 逐帧（右下角那套）虽然要重绘，但盒子只有 176px，可以接受。
- 别给 `<audio>` 接 `createMediaElementSource`（见第二节那条经验；离线 `decodeAudioData` 可以），也别在滚动/动画里读 `getBoundingClientRect()`。

## 十一、音量（语音 / 音乐 / 音效）

设置面板里「声音」是总开关，下面三条滑条各管一路，互不影响：

| 滑条 | 管什么 | 默认 | 代码里的名字 |
| --- | --- | --- | --- |
| 语音 | 右下角那只被摸时说的话（`ps1~3.mp3`） | 100% | `state.voice` |
| 音乐 | 背景音乐（`assets/audio/bgm/` 里那 8 首） | 45% | `state.bgm` |
| 音效 | 出场那一声、炫彩那一声、特邀嘉宾那一声、拉灯声 | 100% | `state.fx` |

- 拉的时候是实时的：`input` 事件里直接改 `<audio>.volume`，不用关弹窗就生效（`applyVolumes()` 会把三条一起推到所有正在响的声音上）。
- 存哪儿：还是 `localStorage` 的 `mycorner.state.v1`，和计数、开关放一起，值是 0–1 的小数（`"voice":1,"bgm":0.45,"fx":1`）。
- 拉到 0：球会变成空心，右边写「静音」；「声音」总开关一关，整块滑条变淡并点不动，同时把正在响的音效和语音掐掉（BGM 不掐，那是它自己那个「音乐」按钮管的）。
- 派对模式（《Friends' Wine》）照旧：所有音效、语音一律让路，只留 BGM——这时候「音乐」滑条就是唯一还起作用的那条。
- 音效滑条松手时会试听一声（`change` 事件），方便找合适的音量。
