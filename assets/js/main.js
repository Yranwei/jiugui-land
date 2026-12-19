/* ============================================================
   My Corner — 交互脚本
   想改文案 / 台词 / 关卡 / 功能卡片，全部在下面的 CONFIG 里。
   ============================================================ */

const CONFIG = {
  siteName: "JiuGui Land",

  // 每戳满这么多次，放一次礼花
  goalStep: 100,

  // 每次点击随机说一句，{n} 会被替换成当前次数
  // 设定：她是「病娇女友」——黏人、占有欲强，但被摸头的时候是真的很高兴
  lines: [
    "你来啦，我可是一直在这儿等你",
    "再点一下嘛，我又不会咬人……大概",
    "刚才去哪儿了？我一直盯着门口哦",
    "这次可别想跑掉了",
    "已经是第 {n} 次了，你果然离不开我",
    "一直点我也可以，我不嫌多",
    "只准看着我一个人哦",
  ],

  // 满整数关时说的台词
  milestoneLines: [
    "第 {n} 次！你比我想的还要黏人",
    "{n} 次了，这朵礼花是给你的奖励",
    "整 {n} 次……我都记着呢，一次都没漏",
  ],

  // 长时间没人点，舞台中间的字会换成下面这句
  idleLine: "……你去哪儿了？我等你好久了",
  idleDelay: 18000,

  // 小概率抽到的炫彩款：出现概率 + 它自己的台词
  rainbowChance: 0.01, // 1% ≈ 平均 100 次一只
  rainbowPity: 200, // 但连点 200 次没出，下一次必出，免得一整天见不到
  rainbowLines: [
    "诶，我今天变成彩虹色了，只给你看",
    "这么稀有的我，被你撞见了",
    "运气这么好，那就……归你了",
  ],

  // 摸头时说的话：被摸的时候她是高兴的
  petLines: [
    "唔……好舒服，再摸一会儿",
    "嘿嘿，手不准拿走哦",
    "你摸我的时候，眼睛都在笑",
    "再多摸几下嘛……就几下",
    "被摸头的话，我会更黏你的",
    "别停呀，我还想要",
  ],
  rainbowPetLines: ["彩虹头也只给你一个人摸", "掉色了也不许停手哦"],

  // 舞台中间平时显示的字
  hintText: "点下面的「干杯」她就跑出来，跑的时候可以按住摸头",

  // 后续功能卡片：加一条这里就会自动多一张卡
  features: [
    { emoji: "🎁", title: "每日签到", desc: "每天第一次戳，解锁一句隐藏台词。", tag: "计划中" },
    { emoji: "🏆", title: "成就系统", desc: "戳到 10 / 100 / 1000 次各有徽章。", tag: "计划中" },
    { emoji: "🎨", title: "换装模式", desc: "给她挂上不同的表情和头饰。", tag: "计划中" },
    { emoji: "💬", title: "自定义台词", desc: "在页面上直接编辑她要说的话。", tag: "计划中" },
  ],
};

/* ---------------- 状态 ---------------- */
const STORAGE_KEY = "mycorner.state.v1";

const defaultState = {
  count: 0,
  sound: true,
  particles: true,
  viz: true,
};

let state = loadState();

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...defaultState };
    return { ...defaultState, ...JSON.parse(raw) };
  } catch {
    return { ...defaultState };
  }
}

function saveState() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    /* 无痕模式 / file:// 下可能不可用，忽略即可 */
  }
}

/* ---------------- DOM ---------------- */
const $ = (sel) => document.querySelector(sel);

const el = {
  stage: $("#stage"),
  runway: $("#runway"),
  runnerTpl: $("#runnerTpl"),
  probe: $("#stageProbe"),
  stageHint: $("#stageHint"),
  stageViz: $("#stageViz"),
  burst: $("#burst"),
  popBtn: $("#popBtn"),
  settingsDialog: $("#settingsDialog"),
  creditsDialog: $("#creditsDialog"),
  optSound: $("#optSound"),
  optParticles: $("#optParticles"),
  optViz: $("#optViz"),
  btnReset: $("#btnReset"),
  cornerGif: $("#cornerGif"),
  cornerFront: $("#cornerGifFront"),
  cornerGlove: $("#cornerGlove"),
  guestBtn: $("#guestBtn"),
  guestLabel: $("#guestLabel"),
  guestBadge: $("#guestBadge"),
  guestFile: $("#guestFile"),
  guestReset: $("#guestReset"),
  bgmBtn: $("#bgmBtn"),
  bgmNext: $("#bgmNext"),
  toast: $("#toast"),
};

const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/* ---------------- 音效（三个 mp3：普通 / 炫彩 / 特邀嘉宾） ---------------- */
const SOUND_SRC = {
  common: "assets/audio/common.mp3",
  special: "assets/audio/special.mp3",
  guest: "assets/audio/guest.mp3",
};

// 普通款：每次点击都复制一份自己播，可以叠着响，互不打断
const commonProto = new Audio(SOUND_SRC.common);
commonProto.preload = "auto";

// 特邀嘉宾：单独一条 guest.mp3
const guestProto = new Audio(SOUND_SRC.guest);
guestProto.preload = "auto";

// 炫彩款：只有一份，出场时把正在响的全部掐掉
const specialAudio = new Audio(SOUND_SRC.special);
specialAudio.preload = "auto";

const liveCommon = new Set();
let specialPlaying = false; // 炫彩音效正在响：这期间其他声音一律不打扰
let specialToken = 0;

function stopAllSound() {
  liveCommon.forEach((a) => {
    try {
      a.pause();
      a.currentTime = 0;
    } catch {}
  });
  liveCommon.clear();
}

function playSound(kind = "common") {
  if (!state.sound) return;
  try {
    if (kind === "special") {
      // 上一条炫彩还没放完就让它放完，不重启也不插队
      if (specialPlaying) return;

      stopAllSound();
      specialPlaying = true;
      const my = ++specialToken;

      specialAudio.pause();
      specialAudio.currentTime = 0;

      const unlock = () => {
        if (my === specialToken) specialPlaying = false;
      };
      specialAudio.addEventListener("ended", unlock, { once: true });
      specialAudio.addEventListener("error", unlock, { once: true });

      const p = specialAudio.play();
      if (p && p.catch) p.catch(unlock);

      // 兜底：万一 ended 没触发（后台标签页等），按音频长度解锁
      const len = (specialAudio.duration || 3.5) * 1000;
      setTimeout(unlock, len + 400);
      return;
    }

    // 炫彩播放期间，普通音效一律静音，等它放完再恢复
    if (specialPlaying) return;

    // 特邀嘉宾：走自己的 guest.mp3
    if (kind === "guest") {
      const g = guestProto.cloneNode();
      liveCommon.add(g);
      const doneGuest = () => liveCommon.delete(g);
      g.addEventListener("ended", doneGuest, { once: true });
      g.addEventListener("error", doneGuest, { once: true });
      const pg = g.play();
      if (pg && pg.catch) pg.catch(doneGuest);
      return;
    }

    // 普通音效各播各的，允许重叠
    const a = commonProto.cloneNode();
    liveCommon.add(a);
    const done = () => liveCommon.delete(a);
    a.addEventListener("ended", done, { once: true });
    a.addEventListener("error", done, { once: true });

    const p = a.play();
    if (p && p.catch) p.catch(done);
  } catch {
    /* 静默失败，不影响主流程 */
  }
}

/* ---------------- 右下角的摸摸语音（ps1–3：一条说完再冷 5 秒） ---------------- */
const PS_LIST = ["assets/audio/ps1.mp3", "assets/audio/ps2.mp3", "assets/audio/ps3.mp3"];
const PS_COOLDOWN = 3000; // 这一条播完之后，隔这么久才许下一条

const psAudio = new Audio();
psAudio.preload = "auto";
let psIdx = -1;
let psBusy = false; // 正在播：不许打断，也不许叠第二条
let psReadyAt = 0; // 这个时间点之前不触发
let psTimer = 0;

function psPick() {
  if (PS_LIST.length <= 1) return 0;
  let i = Math.floor(Math.random() * PS_LIST.length);
  if (i === psIdx) i = (i + 1) % PS_LIST.length; // 别连着说同一句
  return i;
}

function psRelease() {
  psBusy = false;
  psReadyAt = Date.now() + PS_COOLDOWN;
  clearTimeout(psTimer);
  psTimer = 0;
}

// 元数据到了再按真实长度重新上保险（没拿到就先按 4 秒估）
psAudio.addEventListener("loadedmetadata", () => {
  if (!psBusy) return;
  clearTimeout(psTimer);
  psTimer = setTimeout(psRelease, (psAudio.duration + 0.6) * 1000);
});

function cornerVoice() {
  if (!state.sound || !PS_LIST.length) return;
  if (psBusy) return; // 上一条还没说完，等它说完
  if (Date.now() < psReadyAt) return; // 还在冷场里

  psIdx = psPick();
  psBusy = true;
  try {
    psAudio.pause();
    psAudio.src = PS_LIST[psIdx];
    psAudio.currentTime = 0;
  } catch {}

  psAudio.addEventListener("ended", psRelease, { once: true });
  psAudio.addEventListener("error", psRelease, { once: true });

  const p = psAudio.play();
  if (p && p.catch) p.catch(psRelease);

  // 兜底：ended 万一没来（切后台之类），按长度硬解锁
  const len = isFinite(psAudio.duration) && psAudio.duration > 0 ? psAudio.duration : 4;
  clearTimeout(psTimer);
  psTimer = setTimeout(psRelease, (len + 0.8) * 1000);
}

/* ---------------- 粒子特效 ---------------- */
const PARTICLE_SYMBOLS = ["✦", "💗", "🌸", "✨", "💫", "⭐"];

function burst(count = 9, spread = 1, x = null, y = null) {
  if (!state.particles || reduceMotion) return;

  const rect = el.stage.getBoundingClientRect();
  const cx = x === null ? rect.width / 2 : x;
  const cy = y === null ? rect.height * 0.62 : y;

  for (let i = 0; i < count; i += 1) {
    const p = document.createElement("span");
    p.className = "particle";
    p.textContent = PARTICLE_SYMBOLS[Math.floor(Math.random() * PARTICLE_SYMBOLS.length)];

    const dx = (Math.random() - 0.5) * 220 * spread;
    const dy = -(60 + Math.random() * 150) * spread;
    const rot = (Math.random() - 0.5) * 120;

    p.style.left = `${cx + (Math.random() - 0.5) * 120}px`;
    p.style.top = `${cy}px`;
    p.style.setProperty("--dx", `${dx}px`);
    p.style.setProperty("--dy", `${dy}px`);
    p.style.setProperty("--rot", `${rot}deg`);
    p.style.fontSize = `${12 + Math.random() * 12}px`;
    p.style.animationDelay = `${Math.random() * 120}ms`;

    el.burst.appendChild(p);
    p.addEventListener("animationend", () => p.remove(), { once: true });
  }
}

/* ---------------- 跑道上的节奏条：跟着背景音乐打拍子（原来是打台词的位置） ---------------- */
/* 字幕已经整块删掉了，这里换成一排会跟着歌上下跳的柱子。
   **不用 Web Audio**：之前接 AnalyserNode 那版一开音乐就没声音、页面还卡住
   （`createMediaElementSource` 把 <audio> 拽进 AudioContext，上下文一 suspended 就整条静音），
   现在改成纯 CSS 变量 + 拍子时钟，音频完全不动，绝对安全。
   时间轴优先用 `bgmAudio.currentTime`，所以暂停就停在那一格、换歌就从新的 0 秒重新打拍。 */
const VIZ_BARS = 40;
const VIZ_IDLE = 0.12; // 没音乐时的底线高度
const VIZ_BPM = 96; // 打拍的速度（只影响动画节奏，不碰音频）
const VIZ_BEAT = 60 / VIZ_BPM; // 一拍多少秒

let vizBars = [];
let vizLevels = [];
let vizRaf = 0;
let vizDemo = false; // ?viz=demo：没音乐也让它跳，方便截图验收

/* 伪随机（同一个 n 永远得到同一个数）：每根柱子每一拍"打多高"都靠它，
   这样看起来是随节奏起伏，而不是每根一起整整齐齐地动 */
function vizNoise(n) {
  const s = Math.sin(n * 12.9898) * 43758.5453;
  return s - Math.floor(s);
}

function vizBuild() {
  if (!el.stageViz || vizBars.length) return;
  vizDemo = new URLSearchParams(location.search).get("viz") === "demo";
  const frag = document.createDocumentFragment();
  for (let i = 0; i < VIZ_BARS; i += 1) {
    const bar = document.createElement("i");
    bar.style.setProperty("--v", String(VIZ_IDLE));
    frag.appendChild(bar);
    vizBars.push(bar);
    vizLevels.push(VIZ_IDLE);
  }
  el.stageViz.appendChild(frag);
  el.stageViz.classList.toggle("is-off", !state.viz);
}

function vizStep(now) {
  vizRaf = requestAnimationFrame(vizStep);
  if (!vizBars.length || !state.viz) return;

  const playing = !!(bgmOn && bgmAudio && !bgmAudio.paused && !bgmAudio.ended);
  const live = playing || vizDemo;
  // 放歌时用这首歌自己的时间轴；没放歌（或 demo 模式）用页面时钟
  const clock = playing ? bgmAudio.currentTime : now * 0.001;

  let kick = 0;
  let kick2 = 0;
  let sweep = 0;
  let bi = 0;
  if (live) {
    const beatPos = clock / VIZ_BEAT;
    bi = Math.floor(beatPos);
    const frac = beatPos - bi;
    kick = Math.pow(1 - frac, 2.6); // 每拍砸下来再回落
    kick2 = Math.pow(1 - ((frac * 2) % 1), 4) * 0.45; // 半拍再补一下小的
    sweep = 0.5 + 0.5 * Math.sin(clock * 0.85); // 慢慢涨落，像副歌
  }

  for (let i = 0; i < VIZ_BARS; i += 1) {
    let target;
    if (live) {
      const pos = i / (VIZ_BARS - 1); // 0 = 最左（低音），1 = 最右（高音）
      const body = 1 - pos * 0.6; // 低频那几根本来就更高
      const hit = 0.35 + 0.65 * vizNoise(bi * 37 + i * 11); // 这一拍这根打多高（每拍都换）
      const wob = 0.5 + 0.5 * Math.sin(clock * 2.7 + i * 0.7); // 细碎抖动
      let v = (kick * 0.95 + kick2) * hit * body + wob * 0.2 * (1 - body * 0.5);
      v *= 0.72 + 0.5 * sweep;
      v = Math.max(0, Math.min(1, v * 0.92));
      target = VIZ_IDLE + v * (1 - VIZ_IDLE) * 0.97; // 留 3% 顶，别被容器裁成平头
    } else {
      // 没音乐：一条很轻的呼吸波
      target = VIZ_IDLE * (0.62 + 0.38 * Math.sin(now * 0.0014 + i * 0.42));
    }

    const cur = vizLevels[i];
    // 起得快、落得慢，才像被打了一下的那种弹性
    vizLevels[i] = target > cur ? cur + (target - cur) * 0.55 : cur * 0.88;
    if (Math.abs(vizLevels[i] - cur) > 0.004) {
      vizBars[i].style.setProperty("--v", vizLevels[i].toFixed(3));
    }
  }
}

function vizStart() {
  if (vizRaf || reduceMotion) return;
  vizRaf = requestAnimationFrame(vizStep);
}

/* 兼容原来的调用点：台词已经不下场了，这两个函数现在什么都不做，
   留着是为了不动 spawnRun / petRunner 那一堆调用点。 */
function speakOn() {}

function speak() {}

/* ---------------- 摸头：按住才摸 ---------------- */
const PET_LOOP = 720; // 手套一下的时长，和 CSS 里 glovePress 对齐
const PET_FIRST = 200; // 手套落到她头上、她被按扁的时刻
const PET_MIN = 460; // 最短摸一下：快速点一下也能看见她弹一次

/* 按住期间：到点让她 Q 弹一下，隔一个 PET_LOOP 再来一下 */
function runnerPressTick(node) {
  if (!node._patChain) return;
  node.classList.add("is-patting");
  setTimeout(() => node.classList.remove("is-patting"), 260);
  node._pat = setTimeout(() => runnerPressTick(node), PET_LOOP);
}

function startRunnerPress(node) {
  if (!node || node.dataset.press === "1") return;
  node.dataset.press = "1";
  node._pressAt = Date.now();
  node.classList.add("is-petting");
  if (!node._patChain) {
    node._patChain = true;
    node._pat = setTimeout(() => runnerPressTick(node), PET_FIRST);
  }
}

function stopRunnerPress(node, force) {
  if (!node || node.dataset.press !== "1") return;
  delete node.dataset.press;
  const rest = force ? 0 : Math.max(0, PET_MIN - (Date.now() - (node._pressAt || 0)));
  setTimeout(() => {
    if (node.dataset.press === "1") return; // 这中间又按住了
    node._patChain = false;
    clearTimeout(node._pat);
    node._pat = null;
    node.classList.remove("is-petting", "is-patting");
  }, rest);
}

/* 手指在别处松开也要停下 */
let pressedRunner = null;

/* 长按摸头松手时，浏览器算出来的 click 往往落在舞台上（她早跑走了，
   手指是抬在空白处的），舞台又是「点一下就冒一只」，于是就白送一只。
   所以只要这一次按下是从她身上（或右下角那只）开始的，
   松手之后的 800ms 里舞台的点击一律不算数。 */
let stageClickGuardUntil = 0;
let pressOnPet = false; // 这一下是按在她身上的（松手后别再冒一只）

function guardStageClick() {
  stageClickGuardUntil = Date.now() + 800;
}

function releaseRunnerPress() {
  if (!pressedRunner) return;
  stopRunnerPress(pressedRunner);
  pressedRunner = null;
}

function petRunner(node) {
  if (!node || node.dataset.petting === "1") return;
  node.dataset.petting = "1";
  node.classList.add("is-petted");

  // 在她脑袋上撒几颗星
  const stageRect = el.stage.getBoundingClientRect();
  const rect = node.getBoundingClientRect();
  burst(8, 0.8, rect.left - stageRect.left + rect.width / 2, rect.top - stageRect.top + rect.height * 0.1);

  const pool = node.classList.contains("runner--rainbow") ? CONFIG.rainbowPetLines : CONFIG.petLines;
  speakOn(node, pool[Math.floor(Math.random() * pool.length)], true);

  setTimeout(() => {
    node.classList.remove("is-petted");
    delete node.dataset.petting;
  }, 360);
}

/* ---------------- 跑动 ---------------- */
const RUN_SPEED = 0.42; // 每毫秒跑多少像素（0.42 ≈ 420px/s），调小 → 跑得更慢
const RUN_MIN = 2000; // 一趟最短时长（毫秒）
const RUN_MAX = 6800; // 一趟最长时长（毫秒）
const MAX_RUNNERS = 10; // 同屏最多几只，太多会拖慢浏览器

let fromSide = -1; // 下一次从哪边出来：-1 左边，+1 右边
let activeRuns = 0; // 场上正在跑的只数
let zTop = 0; // 后出来的盖在前面

function anyRunning() {
  return activeRuns > 0;
}

/* 完全跑到屏幕外需要多少位移：跑道一半 + 她一半 + 一点余量
   k 是这一只的大小倍数，大只的要多跑一点才算完全出屏 */
function offScreenX(k = 1) {
  const runwayW = el.runway.clientWidth;
  const charW = (el.probe.offsetWidth || 1) * k;
  return Math.round(runwayW / 2 + charW / 2 + 12);
}

/* 克隆一只，送它跑一趟；返回这个节点，方便挂台词 */
let dryStreak = 0; // 连续多少只没抽到炫彩

// 每只随机大小，小的显轻快、大的显笨重；上限接近 1 就是 --imgw 的原始尺寸
const K_MIN = 0.42; // 比以前小一档：整体看起来更迷你
const K_MAX = 0.76;

/* opts.src：用别的图（特邀嘉宾）代替 character.png
   opts.quiet：不抽炫彩、不说话（留给特殊场合用） */
function spawnRun(opts = {}) {
  if (activeRuns >= MAX_RUNNERS) return null;

  const node = el.runnerTpl.content.firstElementChild.cloneNode(true);
  node.querySelectorAll("[id]").forEach((n) => n.removeAttribute("id"));
  node.style.zIndex = String(++zTop);

  // 用户上传的图：换成它的地址，并按 contain 摆放（比例不会被拉坏）
  if (opts.src) {
    node.classList.add("runner--guest");
    const img = node.querySelector("img");
    if (img) {
      img.src = opts.src;
      img.removeAttribute("width");
      img.removeAttribute("height");
    }
  }

  // 上传的图多半是整张照片，再缩一点，不然会比小恶魔大一圈
  const k = (K_MIN + Math.random() * (K_MAX - K_MIN)) * (opts.src ? 0.78 : 1);
  node.style.setProperty("--k", k.toFixed(3));

  // 小概率抽到炫彩款；连续没出太多次就保底直接给一只
  const pityHit = dryStreak >= CONFIG.rainbowPity;
  if (pityHit || Math.random() < CONFIG.rainbowChance) {
    node.classList.add("runner--rainbow");
    dryStreak = 0;
  } else {
    dryStreak += 1;
  }

  const side = fromSide;
  fromSide = -fromSide; // 下一只换另一边

  // 素材本身朝左：往右跑要镜像，往左跑保持原样
  node.style.setProperty("--flip", side === -1 ? "-1" : "1");

  // 点她 = 摸头，不冒新的
  node.addEventListener("click", (event) => {
    event.stopPropagation();
    petRunner(node);
  });

  // 按住她才摸：按住不放就一直摸，手松开就停
  node.addEventListener("pointerdown", (event) => {
    event.stopPropagation();
    guardStageClick();
    pressedRunner = node;
    startRunnerPress(node);
  });
  node.addEventListener("pointerleave", () => {
    if (pressedRunner === node) {
      stopRunnerPress(node);
      pressedRunner = null;
    }
  });
  node.addEventListener("pointercancel", () => {
    if (pressedRunner === node) {
      stopRunnerPress(node, true);
      pressedRunner = null;
    }
  });

  el.runway.appendChild(node);

  activeRuns += 1;
  el.stage.classList.add("is-busy");

  /* 开了「减少动态效果」就不横穿，在舞台中间静置一下 */
  if (reduceMotion) {
    node.style.setProperty("--x", "0px");
    setTimeout(() => finishRun(node), 1600);
    return node;
  }

  const off = offScreenX(k);
  const speed = RUN_SPEED * (0.72 + Math.random() * 0.62); // 快的先冲，慢的在后，免得挤成一坨
  const dur = Math.min(RUN_MAX, Math.max(RUN_MIN, (off * 2) / speed));
  const delay = Math.random() * 320;

  node.style.setProperty("--from", `${side * off}px`);
  node.style.setProperty("--to", `${-side * off}px`);
  node.style.setProperty("--dur", `${Math.round(dur)}ms`);
  node.style.animationDelay = `${Math.round(delay)}ms`;

  void node.offsetWidth; // 强制重排，动画才会从头播
  node.classList.add("is-running");

  node.addEventListener("animationend", (event) => {
    if (event.target === node) finishRun(node);
  });

  // 后台标签页动画会被节流，这里补一个兜底清理
  node._guard = setTimeout(() => finishRun(node), dur + delay + 600);

  return node;
}

/* 跑到屏幕外就把它摘掉，不在 DOM 里越堆越多 */
function finishRun(node) {
  if (!node || node.dataset.done) return;
  node.dataset.done = "1";
  clearTimeout(node._guard);
  stopRunnerPress(node, true);
  if (pressedRunner === node) pressedRunner = null;
  node.remove();

  activeRuns = Math.max(0, activeRuns - 1);
  if (activeRuns === 0) el.stage.classList.remove("is-busy");
}

/* ---------------- 界面刷新 ---------------- */
/* 统计卡已经拿掉了，这里只留一个空壳，方便以后想加回来时接上 */
function renderCount() {}
function bumpNumber() {}

/* ---------------- 核心：戳一下 → 跑一趟 ---------------- */
let idleTimer = null;

function pop() {
  state.count += 1;
  const n = state.count;
  const isMilestone = n % CONFIG.goalStep === 0;

  bumpNumber();

  el.popBtn.classList.add("is-pressed");
  setTimeout(() => el.popBtn.classList.remove("is-pressed"), 110);

  const runner = spawnRun();
  const isRainbow = !!runner && runner.classList.contains("runner--rainbow");

  // 普通款放 common.mp3，抽到炫彩才放 special.mp3
  playSound(isRainbow ? "special" : "common");

  if (isRainbow) {
    // 抽到炫彩款：说它自己的台词，再撒一把星星
    const line = CONFIG.rainbowLines[Math.floor(Math.random() * CONFIG.rainbowLines.length)];
    speakOn(runner, line);
    burst(14, 0.9);
  } else if (isMilestone) {
    const line = CONFIG.milestoneLines[Math.floor(Math.random() * CONFIG.milestoneLines.length)];
    speakOn(runner, line.replace("{n}", n.toLocaleString("zh-CN")));
    burst(36, 1.5);
  } else {
    const line = CONFIG.lines[Math.floor(Math.random() * CONFIG.lines.length)];
    speakOn(runner, line.replace("{n}", n.toLocaleString("zh-CN")));
  }

  el.stageHint.textContent = CONFIG.hintText;

  renderCount();
  saveState();
  resetIdle();
}

/* 长时间没人点，舞台中间的字会换成一句嘟囔 */
function resetIdle() {
  clearTimeout(idleTimer);
  idleTimer = setTimeout(() => {
    if (!anyRunning()) el.stageHint.textContent = CONFIG.idleLine;
  }, CONFIG.idleDelay);
}

/* ---------------- 设置 ---------------- */
function bindSettings() {
  el.optSound.checked = state.sound;
  el.optParticles.checked = state.particles;
  el.optViz.checked = state.viz;

  el.optSound.addEventListener("change", () => {
    state.sound = el.optSound.checked;
    saveState();
    if (state.sound) playSound("common"); // 打开时先试听一下
  });

  el.optParticles.addEventListener("change", () => {
    state.particles = el.optParticles.checked;
    saveState();
  });

  el.optViz.addEventListener("change", () => {
    state.viz = el.optViz.checked;
    el.stageViz.classList.toggle("is-off", !state.viz);
    saveState();
  });

  el.btnReset.addEventListener("click", () => {
    if (!window.confirm(`确定要把 ${state.count.toLocaleString("zh-CN")} 次的记录清零吗？`)) return;
    state.count = 0;
    saveState();
    renderCount();
    speakOn(spawnRun(), "诶，账归零了？");
  });

  $("#btnSettings").addEventListener("click", () => el.settingsDialog.showModal());
  $("#btnCredits").addEventListener("click", () => el.creditsDialog.showModal());
}

/* ---------------- 功能卡片（页面里已经拿掉，留着方便以后做回来） ---------------- */
function renderFeatures() {}

/* ---------------- 右下角小动画：平时随机播 A / B，被摸的时候换成 C ---------------- */
// 每套两张：完整版（桌沿后面）+ 只有身体的版本（压在桌沿上面）
const CORNER_FRAMES = [
  { back: "assets/img/corner-a.png", front: "assets/img/corner-a-body.png" },
  { back: "assets/img/corner-b.png", front: "assets/img/corner-b-body.png" },
];
// 被摸时的专属姿态（C）：手托腮、侧躺
const CORNER_PET = { back: "assets/img/corner-c.png", front: "assets/img/corner-c-body.png" };
const CORNER_LOOP = 830; // 20 帧、一圈 0.83s，换图对齐到圈末就看不出接缝

let cornerIndex = -1;
let cornerTimer = null;
let cornerShowingPet = false; // 现在贴的是不是被摸专属那套

// 把某一套序列图贴到两层上，并让两层从第 1 帧重新同步播
function cornerApply(set) {
  const layers = [el.cornerGif, el.cornerFront];
  el.cornerGif.style.backgroundImage = `url("${set.back}")`;
  el.cornerFront.style.backgroundImage = `url("${set.front}")`;
  layers.forEach((node) => {
    node.style.animation = "none";
  });
  layers.forEach((node) => {
    void node.offsetWidth;
    node.style.animation = "";
  });
}

function cornerSwitch() {
  // 正在被摸就先不换图，等她松手
  if (cornerShowingPet) {
    clearTimeout(cornerTimer);
    cornerTimer = setTimeout(cornerSwitch, CORNER_LOOP * 2);
    return;
  }

  let next = Math.floor(Math.random() * CORNER_FRAMES.length);
  if (next === cornerIndex) next = (next + 1) % CORNER_FRAMES.length; // 两张时就一定是换另一张

  cornerIndex = next;
  cornerApply(CORNER_FRAMES[next]);

  clearTimeout(cornerTimer);
  cornerTimer = setTimeout(cornerSwitch, CORNER_LOOP * (3 + Math.floor(Math.random() * 4)));
}

// 切到「被摸」的 C 姿态
function cornerShowPet() {
  if (cornerShowingPet) return;
  cornerShowingPet = true;
  clearTimeout(cornerTimer);
  cornerApply(CORNER_PET);
}

// 松手：回到随机 A / B
function cornerShowIdle() {
  if (!cornerShowingPet) return;
  cornerShowingPet = false;
  cornerIndex = -1; // 保证回去时一定换一张
  cornerSwitch();
}

function startCorner() {
  if (!el.cornerGif || !el.cornerFront) return;
  CORNER_FRAMES.concat([CORNER_PET]).forEach((set) => {
    [set.back, set.front].forEach((src) => {
      const im = new Image();
      im.src = src;
    });
  });
  cornerSwitch();
}

/* ---------------- 摸右下角那一只 ---------------- */
/* 同样是按住才摸：按住她就一直摸，手松开 460ms 后停 */
let cornerPressed = false;
let cornerPressAt = 0;
let cornerPatChain = false;
let cornerPatTimer = 0;
let cornerReleaseTimer = 0;

/* 开始跟着手一起动：class 一直留在身上，CSS 里那条 720ms 的 cornerPet
   就自己一轮一轮循环，和手套的 glovePress 是同一个节拍、同一条缓动，
   所以「手落—她扁—手抬—她弹」是连着的，不再是一下一下地跳。 */
function cornerSquish() {
  [el.cornerGif, el.cornerFront].forEach((node) => {
    if (!node) return;
    node.classList.remove("is-settle");
    node.classList.add("is-squish");
  });
}

/* 松手：从被压扁的状态软着回到原位（带一点点回弹），320ms 后收干净 */
function cornerSettle() {
  [el.cornerGif, el.cornerFront].forEach((node) => {
    if (!node) return;
    node.classList.remove("is-squish");
    node.classList.add("is-settle");
  });
  setTimeout(() => {
    [el.cornerGif, el.cornerFront].forEach((node) => {
      if (node) node.classList.remove("is-settle");
    });
  }, 320);
}

function startCornerPress() {
  if (cornerPressed) return;
  cornerPressed = true;
  cornerPressAt = Date.now();
  clearTimeout(cornerReleaseTimer);
  if (el.cornerGlove) el.cornerGlove.classList.add("is-on");
  cornerShowPet();
  cornerVoice(); // 摸摸她的时候随机说一句话（只有声音，没有字幕）
  cornerSquish(); // 和手套同一条 720ms 节拍开始动，一直动到松手
}

function stopCornerPress(force) {
  if (!cornerPressed) return;
  cornerPressed = false;
  const rest = force ? 0 : Math.max(0, PET_MIN - (Date.now() - cornerPressAt));
  clearTimeout(cornerReleaseTimer);
  cornerReleaseTimer = setTimeout(() => {
    if (cornerPressed) return; // 这中间又按住了
    cornerPatChain = false;
    clearTimeout(cornerPatTimer);
    cornerPatTimer = 0;
    if (el.cornerGlove) el.cornerGlove.classList.remove("is-on");
    cornerSettle(); // 软着弹回原位，别硬切
    cornerShowIdle();
  }, rest);
}

function bindCornerPet() {
  if (!el.cornerGif || !el.cornerGlove) return;

  const pre = new Image(); // 先把序列图拉进缓存，第一次摸不闪
  pre.src = "assets/img/glove.png";

  el.cornerGif.addEventListener("pointerdown", (event) => {
    event.preventDefault();
    startCornerPress();
  });
  el.cornerGif.addEventListener("pointerleave", () => stopCornerPress());
  el.cornerGif.addEventListener("pointercancel", () => stopCornerPress(true));
  window.addEventListener("pointerup", () => stopCornerPress());
}
/* ---------------- 特邀嘉宾：上传一张图，之后点按钮就用它跑一趟 ---------------- */
let guestSrc = null;
let toastTimer = 0;

function toast(msg) {
  if (!el.toast) return;
  el.toast.textContent = msg;
  el.toast.classList.add("is-on");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.toast.classList.remove("is-on"), 2800);
}

function markGuestReady() {
  if (el.guestLabel) el.guestLabel.textContent = "特邀嘉宾 · 就位";
  if (el.guestBadge) el.guestBadge.textContent = "✓";
  if (el.guestBtn) el.guestBtn.classList.add("is-ready");
  if (el.guestReset) el.guestReset.classList.remove("is-hidden");
}

function loadGuestFile(file) {
  if (!file) return;
  if (!file.type || file.type.indexOf("image/") !== 0) {
    toast("要选一张图片哦");
    return;
  }
  const url = URL.createObjectURL(file);
  const probeImg = new Image();
  probeImg.onload = () => {
    if (guestSrc && guestSrc.indexOf("blob:") === 0) URL.revokeObjectURL(guestSrc);
    guestSrc = url;
    markGuestReady();
    toast("嘉宾就位，点一下就出来");
  };
  probeImg.onerror = () => {
    URL.revokeObjectURL(url);
    toast("这张图读不出来，换一张试试");
  };
  probeImg.src = url;
}

function spawnGuest() {
  if (!guestSrc) {
    el.guestFile.click();
    return;
  }
  const node = spawnRun({ src: guestSrc });
  if (!node) {
    toast("屏幕上已经挤满啦，等一下再点");
    return;
  }
  const isRainbow = node.classList.contains("runner--rainbow");
  playSound(isRainbow ? "special" : "guest");
  if (isRainbow) burst(14, 0.9);
  speakOn(node, isRainbow ? "闪耀登场！" : "嘉宾来啦～");
  resetIdle();
}

function bindGuest() {
  if (!el.guestBtn || !el.guestFile) return;

  el.guestBtn.addEventListener("click", spawnGuest);

  el.guestFile.addEventListener("change", () => {
    const file = el.guestFile.files && el.guestFile.files[0];
    loadGuestFile(file);
    el.guestFile.value = ""; // 清掉，才能再选同一张
  });

  if (el.guestReset) {
    el.guestReset.addEventListener("click", () => el.guestFile.click());
  }
}

/* ---------------- 背景音乐（左下角的录音机）：七首随机轮播 ---------------- */
// 原曲是 48kHz / 24bit / 双声道的大 wav（20–40MB 一首），仓库里放的是裁过的版本：
// 每首 75 秒、混成单声道、降到 22.05kHz / 16bit，一首 3MB 左右。
// 想换成完整版：把下面的路径改成你自己的文件即可（mp3 也认）。
const BGM_LIST = [
  "assets/audio/bgm/01-welcome-shot.wav",
  "assets/audio/bgm/02-delirium.wav",
  "assets/audio/bgm/03-velvet-wake.wav",
  "assets/audio/bgm/04-daydream.wav",
  "assets/audio/bgm/05-grace.wav",
  "assets/audio/bgm/06-omen.wav",
  "assets/audio/bgm/07-damnation.wav",
];
const BGM_VOLUME = 0.45;
const BGM_ERR_MSG = "音乐没加载出来，看看 assets/audio/bgm/ 里的文件还在不在";

let bgmAudio = null;
let bgmOn = false;
let bgmIdx = -1;
let bgmPlayToken = 0; // 播放代际计数，切歌/开关时自增
let bgmFailStreak = 0; // 连续失败次数（上限 7）

// 随便挑一首，别跟上一首撞
function bgmPickIndex() {
  if (BGM_LIST.length <= 1) return 0;
  let i = Math.floor(Math.random() * BGM_LIST.length);
  if (i === bgmIdx) i = (i + 1) % BGM_LIST.length;
  return i;
}

function bgmSetUi(on) {
  if (!el.bgmBtn) return;
  el.bgmBtn.classList.toggle("is-on", on);
  el.bgmBtn.setAttribute("aria-pressed", on ? "true" : "false");
}

// 切歌或暂停导致的 AbortError 忽略
function bgmIsAbort(err) {
  return !!(err && err.name === "AbortError");
}

function bgmFail() {
  bgmOn = false;
  bgmSetUi(false);
  toast(BGM_ERR_MSG);
}

function bgmPlayNext(firstTime) {
  if (!bgmAudio) return;
  const token = ++bgmPlayToken;
  bgmIdx = bgmPickIndex();
  bgmAudio.src = BGM_LIST[bgmIdx];
  if (!bgmOn) return;
  const p = bgmAudio.play();
  if (p && p.catch) {
    p.catch((err) => {
      if (token !== bgmPlayToken) return; // 已有新操作，跳过
      if (bgmIsAbort(err)) return;
      if (firstTime) bgmFail();
    });
  }
}

function bindBgm() {
  if (!el.bgmBtn) return;

  bgmAudio = new Audio();
  bgmAudio.volume = BGM_VOLUME;
  bgmAudio.preload = "none";
  bgmAudio.addEventListener("playing", () => {
    bgmFailStreak = 0;
  });
  bgmAudio.addEventListener("ended", () => {
    if (bgmOn) bgmPlayNext(false); // 放完一首自动接下一首
  });
  bgmAudio.addEventListener("error", () => {
    if (!bgmOn) return;
    bgmFailStreak += 1;
    if (bgmFailStreak >= BGM_LIST.length) {
      bgmPlayToken += 1; // 吊销旧的 play
      bgmFail();
      return;
    }
    bgmPlayNext(false); // 切下一首
  });

  el.bgmBtn.addEventListener("click", async () => {
    if (bgmOn) {
      bgmPlayToken += 1; // 吊销旧的 play
      bgmAudio.pause();
      bgmOn = false;
      bgmSetUi(false);
      return;
    }
    // 第一次点才真正去拉文件（preload=none，不占首屏流量）
    bgmOn = true;
    bgmFailStreak = 0;
    if (!bgmAudio.src) {
      bgmIdx = bgmPickIndex();
      bgmAudio.src = BGM_LIST[bgmIdx];
    }
    // 先亮起来再等 play()，别让按钮看起来没反应（3MB 要拉一会儿）
    bgmSetUi(true);
    const token = ++bgmPlayToken;

    try {
      await bgmAudio.play();
    } catch (err) {
      if (token !== bgmPlayToken) return; // 已有新操作，跳过
      if (bgmIsAbort(err)) return;
      bgmFail();
    }
  });

  // 换歌：不管当前开关状态，直接跳到另一首开始放
  if (el.bgmNext) {
    el.bgmNext.addEventListener("click", () => {
      bgmOn = true;
      bgmFailStreak = 0;
      bgmSetUi(true);
      bgmPlayNext(true);
      toast("换一首");
    });
  }
}

/* ---------------- 启动 ---------------- */
function init() {
  document.querySelectorAll("[data-site-name]").forEach((node) => {
    node.textContent = CONFIG.siteName;
  });
  document.title = `${CONFIG.siteName} · 点一下就开跑`;

  el.popBtn.addEventListener("click", pop);
  /* 舞台不再接点击：中间那块只负责显示文字，点空白处不召唤。
     现在只有「干杯 / 特邀嘉宾」两个按钮（以及摸头）能让她出来。 */

  // 这一次按下是不是从「她」身上开始的：是的话，松手后压住舞台的点击
  window.addEventListener(
    "pointerdown",
    (event) => {
      pressOnPet = !!(event.target.closest && event.target.closest(".runner, #cornerGif"));
      if (pressOnPet) guardStageClick();
    },
    true
  );
  window.addEventListener(
    "pointerup",
    () => {
      if (pressOnPet) guardStageClick();
      pressOnPet = false;
    },
    true
  );

  // 手指/鼠标在别处松开也要把手套收回来
  window.addEventListener("pointerup", releaseRunnerPress);
  window.addEventListener("pointercancel", releaseRunnerPress);

  bindSettings();
  bindGuest();
  bindBgm();
  vizBuild();
  vizStart();
  resetIdle();
  startCorner();
  bindCornerPet();
}

init();

/* 留给以后扩展：在控制台或新脚本里可以直接调用
   MyCorner.pop()                         戳一下（放一只出来 + 计数）
   MyCorner.run()                         只放一只出来，不计数
   MyCorner.speak("台词")                  让场上最新那只说一句
   MyCorner.CONFIG.lines.push("新台词")     热加台词
   MyCorner.state                          当前状态                                    */
window.MyCorner = {
  pop,
  run: spawnRun,
  speak,
  burst,
  state,
  CONFIG,
  save: saveState,
  render: renderCount,
  corner: cornerSwitch,
};

