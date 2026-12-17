# JiuGui Land

一个「点一下，她就从屏幕某一边冲出来、横穿过去再从另一边溜掉」的互动小站；跑到一半按住她的头还能摸头。纯 HTML / CSS / JS，零依赖、零构建，直接丢到 GitHub Pages 就能跑。

---

## 一、目录结构

```
my-corner/
├── index.html            # 页面结构（改标题、文案在这）
├── assets/
│   ├── css/style.css     # 样式（配色在文件顶部 :root 变量）
│   ├── js/main.js         # 交互逻辑（跑动、摸头、音乐频谱；速度等参数在顶部 CONFIG / RUN_SPEED）
│   ├── img/
│   │   ├── character.png  # 跑道上的角色（已裁到内容边界）
│   │   ├── achievement.png # 按钮左边的干杯像素小图标（抠掉深蓝底、72×72）
│   │   ├── recorder.png   # 左下角「音乐」按钮的录音机小图标（72×72）
│   │   ├── glove.png      # 摸头那只手套（单张静态图，476×508，透明底）
│   │   ├── corner-a.png   # 右下角小动画：序列帧 A（21 帧拼一行，透明底）
│   │   ├── corner-b.png   # 右下角小动画：序列帧 B
│   │   ├── corner-c.png   # 被摸时换上的 C 姿态（托腮侧躺，21 帧拼一行）
│   │   ├── corner-a-body.png # A 的「只有身体」版（底部条带里把粉色头发抠掉）
│   │   ├── corner-b-body.png # B 的「只有身体」版
│   │   └── corner-c-body.png # C 的「只有身体」版
│   └── audio/
│       ├── common.mp3     # 普通出货音效（可重叠）
│       ├── special.mp3    # 炫彩专属音效（独占，放完才恢复）
│       ├── guest.mp3      # 特邀嘉宾的专属音效
│       ├── ps1~3.mp3      # 右下角被摸头时随机说的一句（说完冷 3 秒）
│       └── bgm/           # 7 首背景音乐（每首裁成 75 秒 / 单声道 / 22.05kHz / 16bit，各约 3MB）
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
6. **台词已经整块下线，换成频谱**：舞台中间原来打台词的那块（`#stageSay`、`.stage__say`、`STAGE_SAY_MS`、`stageSay()`、`is-muted` 那一套）全部删掉了，`speakOn()` / `speak()` 留成空函数只为不动 `spawnRun()` / `petRunner()` 里那一堆调用点——所以现在她出场、被摸都**不出字**，只出声。那个位置改成一排跟着背景音乐跳的柱子（`#stageViz` / `.stage__viz`，40 根 `<i>` 由 `vizBuild()` 生成），细节见下面「跑道上的节奏条」。
7. 每次点击方向左右交替（`fromSide` 取反），所以下一只会从另一侧冲过来。
8. **炫彩款**：每只出场时按 `CONFIG.rainbowChance`（默认 0.01，即 1% ≈ 平均 100 次一只）掷一次骰子，中了就加上 `.runner--rainbow`：多一层缓慢旋转的彩虹光晕（`.bob::before` 的 conic-gradient）+ 图片本身 `hue-rotate` 色相流转，还会说它自己那组台词、撒一把星星。另外有保底：连续 `CONFIG.rainbowPity`（默认 200）次没抽到，下一次必定给一只，避免运气背的时候点一整晚都见不到。

9. **摸头**：她跑出来的时候，鼠标点她身上就算摸头——她整体被按扁再弹回来（`petSquish`，一次 340ms）、脑袋上撒几颗星星、说一句专属台词（`CONFIG.petLines`，炫彩款用 `CONFIG.rainbowPetLines`），同时一只灰紫色的手套从上方落下来在她头上摸。**按住她才摸**：按住不放就一直摸（每 720ms 按下来一次，她也跟着一下一下地 Q 弹），手松开就停；轻点一下也算摸了一下（最短 460ms）。点她**不会**再冒新的一只（事件被 `stopPropagation` 拦住），想叫新的就点空白处或按钮。

### 跑道上的节奏条（原来打台词的那块）

舞台中间那排柱子会跟着背景音乐上下跳。**它不读真实频谱，是假的**——但是故意的：

> 第一版是用 Web Audio 的 `AnalyserNode` 读真频谱的，结果一开音乐就没声音、页面还卡住：`createMediaElementSource()` 会把 `<audio>` 整个拽进 `AudioContext`，只要上下文不是 running（自动播放策略/设备切换/切后台都会），整条音频就静音；上下文和播放器抢时钟时还会把主线程拖住。为了「只要有效果、不要风险」，这一版把 Web Audio 全部删掉了，音频路径回到最原始的一个 `<audio>` 元素，绝对不可能再把声音弄没。

怎么做的：

1. **位置**：`#stageViz` 绝对定位，`left: 50%` + `translateX(-50%)`、`bottom: calc(var(--shelfh) - 2px)`（骑在横栏上沿）、`height: calc(var(--imgw) * 0.62)`、`width: min(72%, 560px)`，40 根 `<i>` 用 flex 平分宽度（`max-width: 10px`）。整排想往上挪就改 `bottom`，想更高就改 `height` 的倍数。
2. **只动 transform**：柱高是 `transform: scaleY(var(--v))`（`transform-origin: 50% 100%`），布局高度固定，60fps 改 40 个自定义属性不会触发重排。
3. **时钟**：`vizStep()` 里放歌时用 `bgmAudio.currentTime`，所以暂停就停在那一格、换歌从新歌的 0 秒重新打拍；没放歌/`?viz=demo` 时退回 `performance.now()`。
4. **拍子**：`VIZ_BPM = 96` → 一拍 `VIZ_BEAT ≈ 0.625s`；`kick = (1 - 拍内相位)^2.6` 是每拍砸下来再回落的包络，再叠一个半拍的 `kick2` 和 `sweep`（正弦慢涨落，像副歌）。
5. **每根柱子各自的性格**：`vizNoise(n)` 是个纯函数伪随机（`sin(n*12.9898)*43758.5453` 取小数），用「第几拍 + 第几根」当种子，所以每拍的每一根高度都不一样，但同一拍重复播也一样；再乘 `body = 1 - pos*0.6` 让左边的低音柱天然更高。
6. **弹性**：上升 `cur + (target-cur)*0.55`、下降 `cur*0.88`，是「被打一下」的起落，不是线性跟随。
7. **没放音乐时**：退回一条很轻的呼吸波（`VIZ_IDLE 0.12` 打底 + 慢正弦），不是死平线；`prefers-reduced-motion: reduce` 时压根不启动 `requestAnimationFrame`。
8. **关掉**：设置里「音乐频谱」开关（`state.viz`）→ 给 `.stage__viz` 加 `.is-off`（`opacity: 0`），循环里也直接 `return`。
9. **`?viz=demo`**：不点音乐也让柱子跳，方便不开声音看效果。

**为什么不再有字幕**：`#stageSay`、`.stage__say`、`STAGE_SAY_MS`、`stageSay()`、`el.stageHint` 的 `is-muted` 全部删了；`speakOn()` / `speak()` 变成空函数，只为不改 `spawnRun()` / `petRunner()` / 清零按钮里那些调用点。她出场、被摸现在都只有声音，文字一个都不留。
### 摸头的那只手：手套动画（跑道上的和右下角的共用）

`assets/img/glove.png` 现在是**一张静态图**（476×508 透明底），原素材换了新的 `Darling_Standby.png`（1280×720 纯白底），裁 (792,178,476,508) → 近白（RGB 均 ≥246）抠透明。以前那张 `Darling_Standby.gif` 拆出来的 25 帧横条已经不用了。

- **播放**：`.glove__hand` / `.corner-glove .glove__hand` 用 `background-size: 100% 100%` 铺满整个盒子（单张图，不再有逐帧 `background-position`、也没有 `glovePat` 这个 keyframes 了）。指头不再自己抖，摸头的感觉全靠下面两层整体的落/起和横向抹动。
- **动作分两层做，所以看起来像真在摸**：
  1. `@keyframes glovePress`（挂在中间的 `.glove__arm` 上，720ms 一个来回）：手先抬在她的斜上方（`translateY(-13%)` + `rotate(-5deg)`），30%（约 216ms）落到头上，46% 再往下按到 `translateY(14%)`，58% 起手，100% 抬回去。旋转中心故意放在**画面右侧外**（`transform-origin: 130% 96%`），所以转起来是「整条手臂抬落」而不是原地晃。**手套不跟着角色镜像**：素材本身就是「手从右上伸下来、掌心朝左下」，一旦跟着 `--flip` 翻过去，手的落点会跑到她头的另一侧、和她隔开一大截（向左跑和向右跑看起来完全两个位置，就是这个 bug）。两边朝向都用同一只手、同一个落点，才一致。
  2. `@keyframes gloveRoll`（挂在 `.glove__hand` 上，同 720ms）：主体是**整只手横着来回滑**（`translateX` ±14%，等于手掌在她头发上真的抹了一段），再绕手腕（`transform-origin: 76% 90%`）补 ±4° 的倾角。旋转别加太大——转多了手会从她头上抬起来，"摸"就变成"挥手"了。
  3. 单张静态图之后没有逐帧微动了；想再要一点指头的小抖动，得另外把 `glove.png` 换回序列图。
- **为什么会跟着她的头一起下沉**：她被打扁是 `scale(1.08, 0.9)`（脚底为原点），头顶大约下沉 10% 的身高 ≈ 手套高度的 17%；所以手套的「按住」那两帧 `translateY` 也给到 12–14%，两者基本同步，手不会浮在她头顶上方。
- **跑道上的**：`.glove` 是 `.runner` 的子元素，`left: 50% / bottom: 47% / width: 40% / margin-left: -12% / aspect-ratio: 476/508 / transform: rotate(-9deg)`（`margin-left` 是把手往她头中间挪一点，改这个数就能左右挪手），全是角色盒子的百分比，所以她随机变大变小时手同步缩放、位置不偏。出现条件是 `.runner.is-petting`：`pointerdown` 加上，`pointerup` / `pointercancel` / `pointerleave`（以及窗口上抬起）后摘掉。
- **右下角的**：`#cornerGlove` 是 `position: fixed`（`z-index: 7`，压在桌沿和小动画上面），位置和大小都按 `--corner-w` 换算，所以和她的头是同一个相对位置。按住她（`.corner-gif--back` 接了指针事件）就加 `.is-on`，松开/移出摘掉。
- **被摸的她也 Q 弹**：跑道上的是 `petSquish` 挂在 `img` 上（不是 `.bob`，这样跑动的 `jellyRun` 不会被顶掉，两个挤压能叠在一起）；右下角是 `#cornerGif` 和 `#cornerGifFront` 两层**各缩各的**，而且用的是**连续动画**、不是「按一下弹一下」：
  - 按住时 `.corner-gif.is-squish` 同时挂两条 animation：`cornerPlay 830ms steps(20) infinite`（她自己的小动画，不能丢）+ `cornerPet 720ms cubic-bezier(0.4, 0, 0.35, 1) infinite`（被摸的形变）。`cornerPet` 和手套的 `glovePress` **同为 720ms、同一拍**，所以手落下来她正好被压扁、手抬起来她正好弹回，两边不再是各弹各的。
  - `cornerPet` 里除了竖向压扁（最深 `scaleY 0.93`），还给了一点点横向撑开（`scaleX` 最深 1.078）、顺着手的 `rotate`（±0.55°）、`translateX`（±0.6%）和往下沉（`translateY` 最深 0.7%）——这样看起来是「被手压下去」而不是原地缩放，松手也不会有生硬的断点。
  - 松手走 `.corner-gif.is-settle`（`cornerSettle 320ms both`：1.04/0.94 → 0.996/1.006 → 1/1，先稍微回抽一下再归位），320ms 后由 JS 把 class 摘掉；`cornerSettle` 是**一次性**的，所以末尾一定停在 `scale(1,1)`，不会留一个歪的姿势。
  - `transform-origin: 50% 100%`（脚底），所以压扁是往下沉、头顶始终贴着手。这里有两个坑：
  1. **桌沿不能跟着缩**。她两层和桌沿是**同级兄弟**（back z4 → 桌沿 z5 → front z6），桌沿是 `position: fixed`、永远不参与任何 `transform`——因为一旦父元素有 `transform` 就会新建层叠上下文，桌沿就没法再"夹"在两层中间了（试过套一个 `.corner-scene` 一起缩，头发会重新浮到桌沿上面来）。
  2. **回弹曲线不能过冲**。松手那条 `cornerSettle` 用单调的关键帧（1.04/0.94 → 0.996/1.006 → 1/1）+ `cubic-bezier(0.22, 0.9, 0.3, 1)`，不能换成带弹性的 `cubic-bezier(0.3, 1.5, 0.5, 1)`：过冲会把缩放顶到 1.09 左右，身体层那条底部遮罩的边界被顶到桌沿顶边**上面**去，于是在她身上露出一条细线（就是之前那个"摸的时候出现一条线"的 bug）。
  3. **竖向不能浅于 0.93**。`cornerPet` 最深那一拍 `scaleY` 就是 0.93（往下再压，分界下移会超过桌沿上方那 4px 的余量，同样会露线）。想让她"更扁"就加 `scaleX`（横向撑开更好看，也不会碰分界）；现在已经给到 1.078。
  4. **`cornerApply()` 会重启动画**。它每次把 `style.animation` 清成 `none` 再 reflow 再置空，会把这一层所有动画（包括 `cornerPet` / `cornerSettle`）重来一遍，所以 `startCornerPress()` 里必须先 `cornerShowPet()` 再 `cornerSquish()`，顺序反了按压动画会被打回第一帧。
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
- 音源是 `assets/audio/bgm/` 里的 **7 首**（`01-welcome-shot` … `07-damnation`），点开时随机挑一首，放完自动接下一首（`ended` 事件里 `bgmPlayNext()`，会避开刚放完的那首），不是单曲循环。清单在 `main.js` 顶部的 `BGM_LIST`，加文件、改顺序都只改这个数组。
- **原曲是 48kHz / 24bit / 双声道的 wav，一首 20–40MB，7 首小两百兆，直接塞进仓库给 GitHub Pages 太重了**。所以仓库里放的是裁过的小版本：每首取一段 75 秒（从 12% 处开始，避开前奏）、混成单声道、降到 22050Hz / 16bit，一首 3MB 左右、七首合计约 21MB；两端各有 1.2 秒淡入淡出，切歌不炸耳朵。
- 想换回完整版或换别的歌：把文件丢进 `assets/audio/bgm/`，改 `BGM_LIST` 就行（mp3 / m4a / wav 都认）。音量在 `BGM_VOLUME`（0.45）。
- 文件是点了按钮才去拉的（`preload="none"`，不占首屏流量）；`play()` 是 promise，被浏览器 autoplay 策略拦下或者文件丢了，会弹一行提示而不是静默失败。

## 三、右下角小动画（平时 A / B 随机播，被摸时换成 C）

右下角那个小的她是另一套素材，和跑道上的不是同一张图。

- 原始 GIF 是 1280×720、**纯白底**、角色只占中间偏右下的一小块（x 400–944 / y 152–720）。直接把 GIF 放上去会带一块白方块，所以先离线处理成序列帧：裁到角色那块 → 白底抠成透明 → 20 帧按顺序拼成一行（第 21 格复制第 1 帧，循环接缝不闪）→ 存成 `corner-a.png` / `corner-b.png`（各 352×365 一帧，整张 7392×365）。
- 页面里用 CSS 播：`background-size: 2100% 100%`（= 21 帧）配合 `background-position` 从 0% 走到 100%，`steps(20)` 逐帧跳，830ms 走完一圈——和原 GIF 的节奏一致，不占 JS。
- 随机：`main.js` 的 `cornerSwitch()` 里从两张里随一张，换图后重启动画从第 1 帧开始，切换时刻对齐到一圈结束（`CORNER_LOOP = 830` 的整数倍，3–6 圈换一次），所以看不出接缝。
- **被摸时的专属姿态是第三套（C）**：`FemmeSoule_Result_C1.gif` 是 1280×720 纯白底、只有 4 帧、她是托腮侧躺。处理方式和 A/B 完全一样（同一个裁切窗口 x 400 / y 152 / 544×564，缩到 352×365），只是帧数少，所以把 4 帧按「每帧连续重复 5 次、第 21 格回到第 1 帧」铺满 21 格——这样 CSS 那边的 `2100% / steps(20) / 830ms` 一个字都不用改。存在 `corner-c.png` + `corner-c-body.png`，由 `CORNER_PET` 常量引用：按住时 `cornerShowPet()` 贴上 C，松手 `cornerShowIdle()` 再随机回 A/B（`cornerShowingPet` 为真时 `cornerSwitch()` 会主动跳过，不会中途把她换回趴着的姿势）。
- 想换成自己的动画：同样准备一张「一行 N 帧、透明底」的序列图，替换 `assets/img/corner-a.png`，把 CSS 里 `.corner-gif` 的 `2100%` 改成 `(N+1)*100%`、`steps(20)` 改成 `steps(N)`，再把 `@keyframes cornerPlay` 的 830ms 改成你的总时长即可。
- **被摸的时候只有语音，屏幕上不出字**：按住她（每次新的 `pointerdown`）会从 `assets/audio/ps1~3.mp3` 里随机挑一条播，规则是「一次只说一句」——正在说的时候再摸不会打断、也不会叠第二条；这一条完整放完（`ended`）之后再冷 3 秒才允许下一次触发，所以狂点也不会变成机关枪。随机时会避开上一句（`psPick()`），不会连着说同一句。三条语音时长分别是 3.37 / 1.93 / 1.91 秒（第一条比 3 秒冷场长一点，所以说完立刻再摸是允许的）。想加第四条就往 `PS_LIST` 里加路径，想改冷场时间改 `PS_COOLDOWN`（现在 3000 毫秒），想关掉就取消设置里「音效」的勾，或者把 `PS_LIST` 清空。
- **她不出字幕**：原先那块「贴在她背后飘一句话」的 `#cornerSay` 已经整块删掉了（连同 `CONFIG.cornerLines`、`CORNER_SAY_MS`、`el.cornerSay` 一起），右下角按住她只出声、不显示任何文字。跑道上那只现在也一个字都不打了（原先打台词的位置改成了音乐频谱，见第二节第 6 条）。
- **底下那条桌沿**（`.desk-edge`）是 `position: fixed`、铺满整宽挂在视口底部的一条渐变条（`z-index: 5`，正好夹在 `#cornerGif` z4 和 `#cornerGifFront` z6 之间），所以她的下半身被压在后面——看起来就是扒着桌边趴着，不会浮空。页脚也留了同高的下内边距，滚到底不会被盖住。
- **桌沿高度不是写死的，是从她的大小算出来的**：`:root` 里先定 `--corner-w: clamp(104px, 13vw, 176px)`（她有多宽），再让 `--ledge: calc(var(--corner-w) * 0.23)`。这样她在任何窗口尺寸、任何浏览器缩放下「被桌沿挡住多少」都是同一个比例，不会出现放大到 180% 突然变成挡到腰、缩到 100% 又只挡到脚的情况。想让她被挡得更深/更浅，只改 `0.23` 这个倍数。
- **桌沿卡在「头发和身体之间」是分两层做的**：`#cornerGif`（`--back`）放完整的那张，在桌沿下面，所以头发连同下半身一起被桌沿挡住；`#cornerGifFront`（`--front`）放 `corner-*-body.png`，它把画面底部条带里的头发整片抠成透明、只留下身体（手套/裙子/靴子），并且 `z-index` 比桌沿高、只用一条底部条带 mask 露出来（`calc(100% - var(--ledge) - 4px)` 往下）。于是同一条分界线上，头发在下面、身体在上面，看起来就是「身子扒在桌沿上、头发垂在桌沿后面」。两层用同一个 `cornerPlay` 动画、换图时一起重启，所以帧是同步的。
- **分界为什么放在桌沿顶边「上方 4px」，而不是桌沿里面**：分界只要落在桌沿里，桌沿那条深色描边就会从她身体上穿过去，看起来就是"摸头的时候有一条线"。放到桌沿上面 4px，她的身体就会把那条描边盖住、描边在她身上"断掉"，才像真的趴在桌上。被摸时她从底边缩到 0.93，分界跟着下移约 3px，4px 这点余量刚好还留在桌沿上方（换成 0.9 以下就得把这个数加大）。
- 想自己重做 body 版（把头发彻底去掉、连描边都不留）：在底部条带（365 行里的最后 110 行）里依次做——① 半透明像素（alpha < 200，那是地上的软阴影和羽化边）清空；② 粉色像素（R−G ≥ 32 且 B−G ≥ 5）清空；③ 只保留「厚实」区域（5×5 邻域里不透明像素 ≥ 14）并向外放 2px；④ 外扩之后**要再验一次粉色**——否则外扩那 2px 会把刚抠掉的粉色描边原样带回来，桌沿上就出现一圈粉色勾边；⑤ 连通域只保留面积 ≥ 1200 的块，零碎头发块和边界上的小碎片全丢。做完头发包括它的黑色描边都会消失，只剩身体压在桌沿上。

## 四、本地预览

直接双击 `index.html` 就能看，不用装任何东西。
想要「像线上一样」的本地服务器（推荐，localStorage 等行为更一致）：

```powershell
cd C:\Users\admin\Doubao\chats\2026-12-16\new-chat\my-corner
python -m http.server 8000
```

然后浏览器打开 http://localhost:8000

## 五、部署到 GitHub Pages（网页操作，3 分钟）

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

## 六、想改东西改哪里

| 想改 | 位置 |
| --- | --- |
| 站名（页头 + 标签页标题） | `assets/js/main.js` → `CONFIG.siteName` |
| 主标题 `JiuGui Land`、小字副标题 | `index.html` 里 `.title` 与 `.eyebrow`（标题下面原来那段说明文字已经删掉了，跑道直接提上来贴着她） |
| 跑动速度 | `main.js` → `RUN_SPEED`（0.42 ≈ 420px/s，调小更慢），单趟时长另受 `RUN_MIN` / `RUN_MAX` 限制 |
| 同屏最多几只 | `main.js` → `MAX_RUNNERS`（默认 10，机器性能弱可以调小） |
| 随机大小范围 | `main.js` → `K_MIN` / `K_MAX`（默认 0.42–0.76，越小越迷你；特邀嘉宾的上传图会再乘 0.78） |
| 炫彩出现概率 | `main.js` → `CONFIG.rainbowChance`（0.01 ≈ 1%，即平均 100 次一只；改 0.05 就更容易见到） |
| 炫彩保底次数 | `main.js` → `CONFIG.rainbowPity`（默认 200，连点这么多下没出就必给一只） |
| Q 弹快慢 | `style.css` → `jellyRun 900ms` |
| 总是从同一边出来 | `main.js` 的 `runOnce()` 里去掉 `fromSide = -fromSide;` 这一行 |
| 舞台上方那行提示字 | `CONFIG.hintText` / `CONFIG.idleLine`（台词已经整块下线，`speakOn()` 现在是空函数） |
| 摸头左右摆多大 | `style.css` → `@keyframes gloveRoll` 里的 `translateX` 百分比（±14%；想更大就加到 ±20%，别超过 ±25%，手会滑出她脑袋） |
| 摸头时说的话 | `CONFIG.petLines`（普通）/ `CONFIG.rainbowPetLines`（炫彩） |
| 摸头的手感 | `style.css` → `@keyframes petSquish` 的三个 `scale` 数值 + `petSquish 340ms` |
| 摸头撒几颗星星 | `main.js` → `petRunner()` 里的 `burst(8, 0.8, …)`，8 是颗数 |
| 手套大小 / 落在哪 | `style.css` → `.glove`（跑道上的：`width: 40%` / `bottom: 50%` / `margin-left: -12%`，都是角色盒子的百分比，手套不镜像）；`.corner-glove`（右下角的：`width: 0.40` / `bottom: 0.60` / `right: 0.18` 全按 `--corner-w` 换算，`rotate(-16deg)` 是倾角） |
| 桌沿在她身上断在哪 | `style.css` → `.corner-gif--front` 的 mask 里那个 `- 4px`（分界比桌沿顶边高多少；她缩得越狠这个数要越大） |
| 手套拍动快慢 | `style.css` → `glovePress 720ms`（整只手落/起）和 `gloveRoll 720ms`（手指碾动），两处要一致；对应 `main.js` 的 `PET_LOOP = 720` |
| 被摸时她弹多少 | 跑道上的 `@keyframes petSquish` 的 scale 数值；右下角的 `@keyframes cornerPet`（横向最深 `scaleX 1.078`、竖向最深 `scaleY 0.93` 不能再小，详见上面「被摸的她也 Q 弹」），注意桌沿 `.desk-edge` 不能加进去 |
| 背景音乐 | 换歌就改 `main.js` 的 `BGM_LIST`（文件放 `assets/audio/bgm/`）；音量改 `BGM_VOLUME`（0.45） |
| 特邀嘉宾那一声 | 换 `assets/audio/guest.mp3` 就行（路径在 `main.js` 的 `SOUND_SRC.guest`）；它和普通那只一样可重叠 |
| 右下角被她摸时说什么 | `main.js` → `PS_LIST`（语音，三条路径）；冷场时间改 `PS_COOLDOWN`（3000 毫秒）。右下角不出字幕，所以她只出声 |
| 右下角手套高低 / 左右 | `style.css` → `.corner-glove` 的 `bottom: calc(var(--corner-w) * 0.60)`（数越小手越低）和 `right: calc(max(8px, env(safe-area-inset-right)) + var(--corner-w) * 0.18)`（数越大手越往左）；同一处的 `transform: rotate(-16deg)` 是她那只手的倾角（负值是逆时针） |
| 右下角被摸的节奏 | `style.css` → `cornerPet 720ms`（要和 `glovePress` 的 720ms、`main.js` 的 `PET_LOOP = 720` 一致）+ 松手的 `cornerSettle 320ms` |
| 节奏条几根 / 多快 | `main.js` → `VIZ_BARS`（默认 40）、`VIZ_BPM`（默认 96，越大打得越急） |
| 特邀嘉宾的入口按钮 | `index.html` 的 `#guestBtn`（文字在 `#guestLabel`，`.cta--guest` 管样式） |
| 上传图的大小 | `main.js` 的 `spawnRun()` 里 `opts.src ? 0.78 : 1`，调这个系数 |
| 点一下最短摸多久 | `main.js` → `PET_MIN`（460ms，快速点一下也能看见她弹一次） |
| 右下角小动画大小 | `style.css` → `.corner-gif` 的 `width: var(--corner-w)`（`:root` 里 `clamp(104px, 13vw, 176px)`，桌沿高度会跟着它走） |
| 右下角换图间隔 | `main.js` → `cornerSwitch()` 里的 `CORNER_LOOP * (3 + …4)`，即 3–6 圈换一次 |
| 被摸时换成哪张姿态 | `main.js` → `CORNER_PET`（对应 `corner-c.png` / `corner-c-body.png`；按住切过去、松手随机回 A/B） |
| 按钮左边的小图标 | `index.html` 里 `.cta__spark` 那个 `<img>`（图是 `assets/img/achievement.png`，72×72 干杯像素图；尺寸在 `style.css` 的 `.cta__spark`） |
| 右下角播放速度 | `style.css` → `.corner-gif` 的 `animation: cornerPlay 830ms` |
| 底部桌沿粗细 | `style.css` → `:root` 的 `--ledge: calc(var(--corner-w) * 0.23)`（改倍数即可，0.23 ≈ 挡住她身高的 22%） |
| 礼花关卡（现在是每 100 次） | `CONFIG.goalStep` |
| 角色大小 | `style.css` 里 `.stage` 的 `--imgw`（横栏粗细会跟着换算） |
| 横栏颜色 | `style.css` 里 `.shelf` 的 `background` 渐变 |
| 配色 | `assets/css/style.css` 顶部 `:root` 的 `--pink` `--plum` 等 |
| 角色图片 | 换掉 `assets/img/character.png`，文件名不变即可（裁到内容边界，见第二节） |

## 七、加新功能（这就是「后续添加」的入口）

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

## 八、小提示

- 页面已适配手机，点击区域够大，`prefers-reduced-motion` 下会自动关掉动画。
- 音效是 `assets/audio/` 下的两个 mp3：普通出的是 `common.mp3`（2.3 秒），抽到炫彩才放 `special.mp3`（3.5 秒）。想换成自己的，直接把两个文件同名替换即可，不用改代码。
- 播放规则：普通音效每次点击都复制一份独立播放，**可以互相重叠**（连点就是好几声叠着响）；一旦抽到炫彩，`special.mp3` 会先把正在响的所有声音 pause 掉再播，并且在它放完之前（约 3.5 秒）后续点击一律不出声，等 `ended` 之后才恢复正常。所以炫彩那一声永远是完整的、听得清的。
- 分享到微信 / QQ 想显示图片，把 `index.html` 里 `og:image` 改成线上完整地址即可。



