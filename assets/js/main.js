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
  rainbowChance: 0.02, // 2% ≈ 平均 50 次一只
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
  viz: true, // 横栏上那排跟着音乐跳的柱子
  // 三路音量，各自 0–1；背景音乐默认 0.45（原来写死的 BGM_VOLUME）
  voice: 1,
  bgm: 0.45,
  fx: 1,
  autoSpeed: 7, // Auto 速度档位：1 最慢 … 10 最快
  // 跑道角色的大小倍数：小恶魔 / 特邀嘉宾各一套，1 就是原来的随机档位
  charScale: 1,
  guestScale: 1,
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
  btnNotice: $("#btnNotice"),
  noticeDialog: $("#noticeDialog"),
  noticeBody: $("#noticeBody"),
  btnCreate: $("#btnCreate"),
  btnFullscreen: $("#btnFullscreen"),
  autoSpeed: $("#autoSpeed"),
  autoSpeedTxt: $("#autoSpeedTxt"),
  autoSpeedWrap: $("#autoSpeedWrap"),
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
  autoBtn: $("#autoBtn"),
  autoLabel: $("#autoLabel"),
  autoMenu: $("#autoMenu"),
  guestReset: $("#guestReset"),
  guestSound: $("#guestSound"),
  guestSoundTxt: $("#guestSoundTxt"),
  guestAudioFile: $("#guestAudioFile"),
  bgmBtn: $("#bgmBtn"),
  bgmNext: $("#bgmNext"),
  eventBtn: $("#eventBtn"),
  eventMenu: $("#eventMenu"),
  snapHand: $("#snapHand"),
  toast: $("#toast"),
  snowfall: $("#snowfall"),
  themeCord: $("#themeCord"),
  themeMeta: document.querySelector('meta[name="theme-color"]'),
  vols: $(".vols--sound"), // 只管音量那一块：总开关关掉时它变淡
  volVoice: $("#volVoice"),
  volVoiceNum: $("#volVoiceNum"),
  volBgm: $("#volBgm"),
  volBgmNum: $("#volBgmNum"),
  volFx: $("#volFx"),
  volFxNum: $("#volFxNum"),
  sizeChar: $("#sizeChar"),
  sizeCharNum: $("#sizeCharNum"),
  sizeGuest: $("#sizeGuest"),
  sizeGuestNum: $("#sizeGuestNum"),
};

// 三路音量都夹在 0–1，坏数据不至于把声音拉爆
function clamp01(v) {
  const n = Number(v);
  if (!isFinite(n)) return 1;
  return Math.min(1, Math.max(0, n));
}

const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/* ---------------- 音效（三个 mp3：普通 / 炫彩 / 特邀嘉宾） ---------------- */
const SOUND_SRC = {
  common: "assets/audio/common.mp3",
  special: "assets/audio/special.mp3",
  guest: "assets/audio/guest.mp3",
  // 事件面板：拉开菜单时一声，选定事件后再随机抽一句「好」
  open: "assets/audio/xuanze.mp3",
  pick: ["assets/audio/hao1.mp3", "assets/audio/hao2.mp3", "assets/audio/hao3.mp3", "assets/audio/hao4.mp3"],
};

// 普通款：每次点击都复制一份自己播，可以叠着响，互不打断
const commonProto = new Audio(SOUND_SRC.common);
commonProto.preload = "auto";

// 特邀嘉宾：单独一条 guest.mp3
const guestProto = new Audio(SOUND_SRC.guest);
guestProto.preload = "auto";

// 嘉宾出场音效：用户自己换过就用上传的那段（blob url）
let guestSoundSrc = null;

// 炫彩款：只有一份，出场时把正在响的全部掐掉
const specialAudio = new Audio(SOUND_SRC.special);
specialAudio.preload = "auto";

const liveCommon = new Set();
let specialPlaying = false; // 炫彩音效正在响：这期间其他声音一律不打扰
let specialToken = 0;
let partyOn = false; // 派对模式（正在放「干杯之歌」）：其他声音全部让路，只留 BGM

// 事件面板的两句提示音：拉菜单 + 选定后随机一句。
// 先各建一个 preload 元素，点下去时只是克隆播放，不用等第一次下载。
const openProto = new Audio(SOUND_SRC.open);
openProto.preload = "auto";
const pickProtos = SOUND_SRC.pick.map((src) => {
  const a = new Audio(src);
  a.preload = "auto";
  return a;
});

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
  // 派对模式里只留 BGM：出场的、炫彩的、嘉宾的都闭嘴
  if (partyOn) return;
  try {
    if (kind === "special") {
      // 炫彩一出就响：上一条还没放完也直接从头上重来，不让它等
      stopAllSound();
      specialPlaying = true;
      const my = ++specialToken;

      specialAudio.pause();
      specialAudio.currentTime = 0;
      specialAudio.volume = clamp01(state.fx);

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

    // 特邀嘉宾：走自己的 guest.mp3；换过音效就放用户上传的那段
    if (kind === "guest") {
      const g = guestSoundSrc ? new Audio(guestSoundSrc) : guestProto.cloneNode();
      g.volume = clamp01(state.fx);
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
    a.volume = clamp01(state.fx);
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

/* 界面提示音（拉菜单 / 选定事件）：跟普通音效一样的规矩——
   关了声音就不响，派对模式只留 BGM，音量走「音效」那一路。 */
function playUiSound(proto) {
  if (!state.sound || !proto) return;
  if (partyOn) return;
  try {
    const a = proto.cloneNode();
    a.volume = clamp01(state.fx);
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

/* 拉开选择面板的那一句：5 秒冷却，反复开关菜单不会叠着响。 */
const OPEN_COOLDOWN = 5000;
let openReadyAt = 0;

function playOpenSound() {
  const now = Date.now();
  if (now < openReadyAt) return;
  openReadyAt = now + OPEN_COOLDOWN;
  playUiSound(openProto);
}

function playPickSound() {
  playUiSound(pickProtos[Math.floor(Math.random() * pickProtos.length)]);
}

/* 三路音量一次推到所有正在响的声音上：
   语音 → 右下角摸摸语音（ps1–3）
   音乐 → 背景音乐
   音效 → 出场 / 炫彩 / 特邀嘉宾 / 拉灯   */
function applyVolumes() {
  const fx = clamp01(state.fx);
  const voice = clamp01(state.voice);
  const bgm = clamp01(state.bgm);

  commonProto.volume = fx;
  guestProto.volume = fx;
  specialAudio.volume = fx;
  cordAudios.forEach((a) => {
    a.volume = fx;
  });
  liveCommon.forEach((a) => {
    a.volume = fx;
  });

  psAudio.volume = voice;

  if (snapAudio) snapAudio.volume = fx;
  if (bgmAudio) bgmAudio.volume = bgm;
}

/* ---------------- 右下角的摸摸语音（ps1–3：一条说完再冷 5 秒） ---------------- */
const PS_LIST = ["assets/audio/ps1.mp3", "assets/audio/ps2.mp3", "assets/audio/ps3.mp3"];
const PS_COOLDOWN = 3000; // 这一条播完之后，隔这么久才许下一条

const psAudio = new Audio();
psAudio.preload = "auto";
// 三句语音也一起预加载：psAudio 要等播的时候才填 src，所以先各建一个 preload 元素
// 把文件拉进缓存，播放时换 src 就直接命中，不会卡在第一次下载
const psPreload = PS_LIST.map((src) => {
  const a = new Audio(src);
  a.preload = "auto";
  try {
    a.load();
  } catch {}
  return a;
});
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
  psAudio.volume = clamp01(state.voice);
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

/* ---------------- 跑道上的节奏条：跟着背景音乐打拍子（站在横栏上沿） ---------------- */
/* 一排会跟着歌上下跳的柱子。
   **不用 Web Audio**：之前接 AnalyserNode 那版一开音乐就没声音、页面还卡住
   （createMediaElementSource 会把 <audio> 整个拽进 AudioContext，上下文一 suspended 就整条静音），
   这里改成纯 CSS 变量 + 拍子时钟，音频完全不动，绝对安全。
   时间轴优先用 bgmAudio.currentTime，所以暂停就停在那一格、换歌就从新的 0 秒重新打拍。 */
const VIZ_BARS = 40;
const VIZ_IDLE = 0.12; // 没音乐时的底线高度
const VIZ_BPM = 96; // 打拍的速度（只影响动画节奏，不碰音频）
const VIZ_BEAT = 60 / VIZ_BPM; // 一拍多少秒

let vizBars = [];
let vizLevels = [];
let vizRaf = 0;
let vizDemo = false; // ?viz=demo：没音乐也让它跳，方便截图验收

/* 伪随机（同一个 n 永远得到同一个数）：每根柱子每一拍"打多高"都靠它，
   这样看起来是随节奏起伏，而不是 40 根一起整整齐齐地动 */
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
const K_MIN = 0.32; // 下限再压一档：偶尔会跑出明显更迷你的一只
const K_MAX = 0.76;
// 具体倍数由「设置 → 角色大小」乘上去（state.charScale / state.guestScale）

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

  // 大小 = 这一只的随机档位 × 设置里对应的倍数（小恶魔和嘉宾各调各的）
  const base = K_MIN + Math.random() * (K_MAX - K_MIN);
  const mul = opts.src ? sizeScale(state.guestScale) : sizeScale(state.charScale);
  node.dataset.kbase = base.toFixed(3); // 留着基数，设置里调大小时好在原地重算
  node.style.setProperty("--k", (base * mul).toFixed(3));

  // 小概率抽到炫彩款；连续没出太多次就保底直接给一只
  // opts.noRainbow：自动召唤一律普通款，也不动保底计数
  // 圣诞曲在放（下雪中）也一样不给异色，保底进度原地不动
  const snowing = document.body.classList.contains("is-snow");
  if (opts.noRainbow || snowing) {
    node.classList.remove("runner--rainbow");
  } else if (dryStreak >= CONFIG.rainbowPity || Math.random() < CONFIG.rainbowChance) {
    node.classList.add("runner--rainbow");
    dryStreak = 0;
  } else {
    dryStreak += 1;
  }

  // 圣诞曲正在放：跑道上的她换成圣诞装（嘉宾不换）
  if (!opts.src && snowing) {
    node.classList.add("runner--xmas");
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

  const off = offScreenX(base * mul);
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

function pop(opts) {
  const silent = !!(opts && opts.silent); // 自动召唤：不计数、不播音效

  if (!silent) {
    state.count += 1;
    bumpNumber();
    el.popBtn.classList.add("is-pressed");
    setTimeout(() => el.popBtn.classList.remove("is-pressed"), 110);
  }

  const n = state.count;
  const isMilestone = !silent && n % CONFIG.goalStep === 0;

  const runner = spawnRun({ noRainbow: silent });
  const isRainbow = !!runner && runner.classList.contains("runner--rainbow");

  // 普通款放 common.mp3，抽到炫彩才放 special.mp3
  if (!silent) playSound(isRainbow ? "special" : "common");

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

  if (!silent) {
    el.stageHint.textContent = CONFIG.hintText;
    renderCount();
    saveState();
  }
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
/* 滑条的填充、数字、aria 一次刷好；区间按 input 自己的 min/max 算，
   这样 0–100 的音量和 50–160 的角色大小都能共用（填充不会错位） */
function paintVol(input, num, percent) {
  if (!input) return;
  const min = Number(input.min) || 0;
  const max = Number(input.max) || 100;
  const p = Math.max(min, Math.min(max, Math.round(percent)));
  const fill = max > min ? ((p - min) / (max - min)) * 100 : 0;
  input.value = p;
  input.style.setProperty("--fill", fill.toFixed(2) + "%");
  input.setAttribute("aria-valuetext", p + "%");
  if (num) num.textContent = p === 0 ? "静音" : p + "%";
  input.classList.toggle("is-zero", p === 0);
}

/* 角色大小倍数的安全值：0.5–1.6，坏数据就退回 1 */
function sizeScale(v) {
  const n = Number(v);
  if (!Number.isFinite(n) || n <= 0) return 1;
  return Math.min(1.6, Math.max(0.5, n));
}

/* 改设置时，跑道上正在跑的也立刻跟着变大变小 */
function applyRunnerScale() {
  document.querySelectorAll(".runner").forEach((n) => {
    const base = Number(n.dataset.kbase);
    if (!base) return;
    const mul = n.classList.contains("runner--guest") ? sizeScale(state.guestScale) : sizeScale(state.charScale);
    n.style.setProperty("--k", (base * mul).toFixed(3));
  });
}

function bindSettings() {
  el.optSound.checked = state.sound;
  el.optParticles.checked = state.particles;
  if (el.optViz) el.optViz.checked = state.viz;
  if (el.vols) el.vols.classList.toggle("is-off", !state.sound);

  el.optSound.addEventListener("change", () => {
    state.sound = el.optSound.checked;
    saveState();
    // 总开关关掉：正在响的一起停，别让音量滑条看起来还能听
    if (!state.sound) {
      stopAllSound();
      try {
        specialAudio.pause();
        psAudio.pause();
      } catch {}
    } else {
      playSound("common"); // 打开时先试听一下
    }
    if (el.vols) el.vols.classList.toggle("is-off", !state.sound);
  });

  el.optParticles.addEventListener("change", () => {
    state.particles = el.optParticles.checked;
    saveState();
  });

  // 节奏条开关：只切透明度，柱子节点留着，再打开时不会重新建一遍
  if (el.optViz) {
    el.optViz.addEventListener("change", () => {
      state.viz = el.optViz.checked;
      saveState();
      if (el.stageViz) el.stageViz.classList.toggle("is-off", !state.viz);
    });
  }

  // 三路音量：语音 / 音乐 / 音效
  [
    { key: "voice", input: el.volVoice, num: el.volVoiceNum },
    { key: "bgm", input: el.volBgm, num: el.volBgmNum },
    { key: "fx", input: el.volFx, num: el.volFxNum },
  ].forEach(({ key, input, num }) => {
    if (!input) return;
    paintVol(input, num, clamp01(state[key]) * 100);
    input.addEventListener("input", () => {
      const percent = Number(input.value);
      paintVol(input, num, percent);
      state[key] = percent / 100;
      saveState();
      applyVolumes();
    });
    // 松手后在音效滑条上给一声，听得出现在的音量
    if (key === "fx") {
      input.addEventListener("change", () => {
        if (state.sound && state.fx > 0.01) playSound("common");
      });
    }
  });

  // 角色大小：小恶魔 / 特邀嘉宾各一条
  [
    { key: "charScale", input: el.sizeChar, num: el.sizeCharNum },
    { key: "guestScale", input: el.sizeGuest, num: el.sizeGuestNum },
  ].forEach(({ key, input, num }) => {
    if (!input) return;
    paintVol(input, num, sizeScale(state[key]) * 100);
    input.addEventListener("input", () => {
      const percent = Number(input.value);
      paintVol(input, num, percent);
      state[key] = percent / 100;
      saveState();
      applyRunnerScale();
    });
  });

  el.btnReset.addEventListener("click", () => {
    if (!window.confirm(`确定要把 ${state.count.toLocaleString("zh-CN")} 次的记录清零吗？`)) return;
    state.count = 0;
    saveState();
    renderCount();
    speakOn(spawnRun(), "诶，账归零了？");
  });

  $("#btnSettings").addEventListener("click", () => el.settingsDialog.showModal());
  bindCreate();
  bindNotice();
  bindFullscreen();
}

/* ---------------- 功能卡片（页面里已经拿掉，留着方便以后做回来） ---------------- */
function renderFeatures() {}

/* ---------------- 右下角小动画：平时随机播 A / B，被摸的时候换成 C ---------------- */
// 每套两张：完整版（桌沿后面）+ 只有身体的版本（压在桌沿上面）
// 「干杯之歌」响起来时 CSS 会把这个元素整体换成 corner-c07.png（见 style.css 的 body.is-party 段），
// 这里的 a/b/c 只在平时用。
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

function cornerSwitch(preferred) {
  // 派对模式里她已经被 CSS 换成 C07 那只了，这时候换图没意义（还会把逐帧动画打回第一帧）
  if (partyOn) {
    clearTimeout(cornerTimer);
    cornerTimer = 0;
    return;
  }

  // 正在被摸就先不换图，等她松手
  if (cornerShowingPet) {
    clearTimeout(cornerTimer);
    cornerTimer = setTimeout(() => cornerSwitch(), CORNER_LOOP * 2);
    return;
  }

  let next;
  if (Number.isInteger(preferred) && preferred >= 0 && preferred < CORNER_FRAMES.length) {
    next = preferred; // 启动时用「已经预取好的那一套」，不另起一次图片请求
  } else {
    next = Math.floor(Math.random() * CORNER_FRAMES.length);
    if (next === cornerIndex) next = (next + 1) % CORNER_FRAMES.length; // 两张时就一定是换另一张
  }

  cornerIndex = next;
  cornerApply(CORNER_FRAMES[next]);

  clearTimeout(cornerTimer);
  cornerTimer = setTimeout(() => cornerSwitch(), CORNER_LOOP * (3 + Math.floor(Math.random() * 4)));
}

/* ---------------- 眨眼：平时定在第一帧，隔几秒才眨一下 ---------------- */
// 正常模式那两张（A/B）都是 21 帧的眨眼循环，一直循环等于一直在眨眼。
// 现在改成「静帧 + 偶尔眨一眼」：JS 到点给两层加上 .is-blinking，
// 一次性跑完整圈（830ms）再摘掉，视觉上就是眨了一次眼睛。
const BLINK_MIN = 4000; // 最短隔 4 秒
const BLINK_MAX = 11000; // 最长隔 11 秒
let blinkTimer = 0;

function scheduleBlink() {
  if (blinkTimer) return;
  blinkTimer = setTimeout(cornerBlink, BLINK_MIN + Math.random() * (BLINK_MAX - BLINK_MIN));
}

function cornerBlink() {
  blinkTimer = 0;
  // 派对变身（C07）或正在被摸时都由各自的无限动画接管，这时候不插手
  if (partyOn || cornerShowingPet || cornerPressed) {
    scheduleBlink();
    return;
  }
  const layers = [el.cornerGif, el.cornerFront].filter(Boolean);
  layers.forEach((node) => node.classList.remove("is-blinking"));
  void el.cornerGif.offsetWidth; // 强制重排，保证每次都是从头播
  layers.forEach((node) => node.classList.add("is-blinking"));
  setTimeout(() => {
    layers.forEach((node) => node.classList.remove("is-blinking"));
  }, CORNER_LOOP + 40);
  scheduleBlink();
}

// 切到「被摸」的状态：换成 C 那套托腮姿态
function cornerShowPet() {
  if (cornerShowingPet) return;
  cornerShowingPet = true;
  clearTimeout(cornerTimer);
  if (CORNER_PET !== CORNER_FRAMES[cornerIndex]) cornerApply(CORNER_PET);
}

// 松手：回到平时的样子
function cornerShowIdle() {
  if (!cornerShowingPet) return;
  cornerShowingPet = false;
  if (CORNER_FRAMES.length > 1) cornerIndex = -1; // 多套时才靠它保证「换一张」
  cornerSwitch();
}

function startCorner() {
  if (!el.cornerGif || !el.cornerFront) return;

  /* 预取策略：先把「马上要演的这套」拉进来，剩下的等闲下来再拉。
     原来是一次性 new Image() 五套序列图，首屏会白占带宽和图片解码内存。 */
  const idle =
    window.requestIdleCallback ||
    ((fn) => setTimeout(() => fn({ timeRemaining: () => 8 }), 1200));

  const warm = (set) => {
    if (!set) return;
    [set.back, set.front].forEach((src) => {
      const im = new Image();
      im.decoding = "async";
      im.src = src;
    });
  };

  const firstIdx = Math.floor(Math.random() * CORNER_FRAMES.length);
  warm(CORNER_FRAMES[firstIdx]);

  const rest = CORNER_FRAMES.filter((_, i) => i !== firstIdx).concat(
    CORNER_PET === CORNER_FRAMES[firstIdx] ? [] : [CORNER_PET]
  );
  if (rest.length) {
    idle(() => {
      rest.forEach((set) => setTimeout(() => warm(set), 0));
    });
  }

  // 变身后要用的那张 141KB：闲下来先拉到缓存，真变身时才不会白一下
  idle(() => {
    const im = new Image();
    im.decoding = "async";
    im.src = "assets/img/corner-c07.png";
  });


  cornerSwitch(firstIdx);
  scheduleBlink(); // 平时定在第一帧，隔几秒才眨一次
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
  if (el.guestSound) el.guestSound.classList.remove("is-hidden");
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

// 换音效：读一段用户选的音频，之后嘉宾出场就放它（默认还是 guest.mp3）
function loadGuestSound(file) {
  if (!file) return;
  if (!file.type || file.type.indexOf("audio/") !== 0) {
    toast("要选一个音频文件哦");
    return;
  }
  const url = URL.createObjectURL(file);
  const probe = new Audio();
  probe.preload = "metadata";
  probe.onloadedmetadata = () => {
    if (guestSoundSrc && guestSoundSrc.indexOf("blob:") === 0) URL.revokeObjectURL(guestSoundSrc);
    guestSoundSrc = url;
    if (el.guestSoundTxt) el.guestSoundTxt.textContent = "音效已换";
    toast("嘉宾音效换好了");
  };
  probe.onerror = () => {
    URL.revokeObjectURL(url);
    toast("这段音频读不出来，换一个试试");
  };
  probe.src = url;
}

function spawnGuest(opts) {
  const silent = !!(opts && opts.silent); // 自动召唤：不出声、不弹提示
  if (!guestSrc) {
    if (silent) return false;
    el.guestFile.click();
    return false;
  }
  const node = spawnRun({ src: guestSrc, noRainbow: silent });
  if (!node) {
    if (!silent) toast("屏幕上已经挤满啦，等一下再点");
    return false;
  }
  const isRainbow = node.classList.contains("runner--rainbow");
  if (!silent) playSound(isRainbow ? "special" : "guest");
  if (isRainbow) burst(14, 0.9);
  speakOn(node, isRainbow ? "闪耀登场！" : "嘉宾来啦～");
  resetIdle();
  return true;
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

  // 换音效：嘉宾就位后出现的第二个小按钮，选一段音频当作嘉宾的出场声
  if (el.guestSound && el.guestAudioFile) {
    el.guestSound.addEventListener("click", () => el.guestAudioFile.click());
    el.guestAudioFile.addEventListener("change", () => {
      const file = el.guestAudioFile.files && el.guestAudioFile.files[0];
      loadGuestSound(file);
      el.guestAudioFile.value = "";
    });
  }
}

/* ---------------- Auto：自动召唤 ---------------- */
// 三种模式：只自动召唤她自己 / 只自动召唤嘉宾 / 两者交替。
// 自动召唤一律静音（silent: true），不计数、不播音效，避免安安静静挂着页面时突然出声。
const AUTO_LABEL = { pop: "Auto·干杯", guest: "Auto·特邀", mix: "Auto·混合" };

// 速度档位 1–10 换算成两次召唤之间的间隔：1 档 4.4 秒一只，10 档 0.8 秒一只
function autoGapFromSpeed(v) {
  const s = Math.min(10, Math.max(1, Math.round(Number(v) || 7)));
  return Math.round(4800 - s * 400);
}

function autoSpeedLabel(v) {
  const s = Math.min(10, Math.max(1, Math.round(Number(v) || 7)));
  if (s <= 3) return "慢";
  if (s <= 7) return "适中";
  return "快";
}

function paintAutoSpeed() {
  const s = Math.min(10, Math.max(1, Math.round(Number(state.autoSpeed) || 7)));
  if (el.autoSpeed) {
    el.autoSpeed.value = String(s);
    // 粉色填充要按滑块自己的 min/max 折算，别写死 50%，否则条和圆球会错位
    const min = Number(el.autoSpeed.min) || 1;
    const max = Number(el.autoSpeed.max) || 10;
    const pct = max > min ? ((s - min) / (max - min)) * 100 : 0;
    el.autoSpeed.style.setProperty("--fill", pct.toFixed(2) + "%");
    el.autoSpeed.setAttribute("aria-valuetext", autoSpeedLabel(s));
  }
  if (el.autoSpeedTxt) el.autoSpeedTxt.textContent = autoSpeedLabel(s);
}

let autoMode = ""; // "" | "pop" | "guest" | "mix"
let autoTimer = 0;

function autoTick() {
  if (!autoMode) return;
  // 混合：每一只都五五开随机，不按顺序轮
  const kind = autoMode === "mix" ? (Math.random() < 0.5 ? "pop" : "guest") : autoMode;
  if (kind === "guest") {
    // 混合模式里还没上传嘉宾时，就退回召唤她自己，不至于空转
    const ok = spawnGuest({ silent: true });
    if (!ok) pop({ silent: true });
  } else {
    pop({ silent: true });
  }
}

function paintAutoMenu() {
  if (!el.autoMenu) return;
  el.autoMenu.querySelectorAll("[data-auto]").forEach((item) => {
    const mode = item.dataset.auto;
    item.classList.toggle("is-active", mode !== "off" && mode === autoMode);
  });
}

function setAutoMode(mode) {
  // 只选「自动召唤嘉宾」但还没上传嘉宾：提示一下，不进入自动
  if (mode === "guest" && !guestSrc) {
    toast("先上传一张嘉宾图，再用自动召唤嘉宾");
    return;
  }
  autoMode = mode;
  clearInterval(autoTimer);
  autoTimer = 0;
  if (mode) {
    autoTimer = setInterval(autoTick, autoGapFromSpeed(state.autoSpeed));
    toast(AUTO_LABEL[mode] + " 开着了，再点一次能关掉");
  } else {
    toast("自动召唤关掉了");
  }

  if (el.autoLabel) el.autoLabel.textContent = mode ? AUTO_LABEL[mode] : "Auto";
  if (el.autoBtn) el.autoBtn.classList.toggle("is-on", !!mode);
  paintAutoMenu();
}

function closeAutoMenu() {
  if (!el.autoMenu) return;
  el.autoMenu.classList.remove("is-open");
  if (el.autoBtn) el.autoBtn.setAttribute("aria-expanded", "false");
}

function bindAuto() {
  if (!el.autoBtn || !el.autoMenu) return;

  el.autoBtn.addEventListener("click", (e) => {
    e.stopPropagation();
    const open = el.autoMenu.classList.toggle("is-open");
    el.autoBtn.setAttribute("aria-expanded", open ? "true" : "false");
    paintAutoMenu();
  });

  el.autoMenu.addEventListener("click", (e) => {
    const item = e.target.closest("[data-auto]");
    if (!item) return;
    e.stopPropagation();
    const mode = item.dataset.auto;
    if (mode === "off") {
      setAutoMode("");
    } else if (mode === autoMode) {
      setAutoMode(""); // 再点一次当前模式 = 关掉
    } else {
      setAutoMode(mode);
    }
    closeAutoMenu();
  });

  document.addEventListener("click", closeAutoMenu);
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") closeAutoMenu();
  });

  // 速度滑条：拖的时候菜单别关，自动正在跑就立刻按新间隔重排
  if (el.autoSpeedWrap) {
    const keepOpen = (e) => e.stopPropagation();
    el.autoSpeedWrap.addEventListener("click", keepOpen);
    el.autoSpeedWrap.addEventListener("pointerdown", keepOpen);
  }
  if (el.autoSpeed) {
    el.autoSpeed.addEventListener("input", () => {
      state.autoSpeed = Number(el.autoSpeed.value) || 7;
      saveState();
      paintAutoSpeed();
      if (autoMode) {
        clearInterval(autoTimer);
        autoTimer = setInterval(autoTick, autoGapFromSpeed(state.autoSpeed));
      }
    });
  }
  paintAutoSpeed();

  paintAutoMenu();
}

/* ---------------- 背景音乐（左下角的录音机）：九首随机轮播 ---------------- */
// 原曲是 48kHz / 24bit / 双声道的大 wav（20–40MB 一首）。
// 前七首仓库里放的是裁过的版本：每首 75 秒、混成单声道、22.05kHz，再编成 96kbps 的 mp3，
// 一首 0.88MB 左右（原来的 wav 一首 3MB，七首要 22MB，首屏会明显拖慢）。
// 第八首 Friends' Wine 是完整版原曲（约 3 分钟），所以它明显大一些——只在轮到它时才下载。
// 第九首是圣诞曲 christmas.mp3，轮到它就整页飘雪。
// 播放顺序是正序 01 → 07 → 01，播完自动接下一首。
// 想换成完整版：把下面的路径改成你自己的文件即可（wav / mp3 / m4a 都认）。
const BGM_LIST = [
  "assets/audio/bgm/01-welcome-shot.mp3",
  "assets/audio/bgm/02-delirium.mp3",
  "assets/audio/bgm/03-velvet-wake.mp3",
  "assets/audio/bgm/04-daydream.mp3",
  "assets/audio/bgm/05-grace.mp3",
  "assets/audio/bgm/06-omen.mp3",
  "assets/audio/bgm/07-damnation.mp3",
];
const BGM_VOLUME = 0.45; // 只作默认值参考：真正的音量在设置的「音乐」滑条里（state.bgm）
const BGM_ERR_MSG = "音乐没加载出来，看看 assets/audio/bgm/ 里的文件还在不在";

// 这一首一响，页面就进「派对模式」：跑道上那群一直 Q 弹拉大（不管有没有人摸），
// 右下角那只只换形态不蹦。一直持续到这首放完（或关掉音乐）。
const BGM_PARTY = "assets/audio/bgm/08-friends-wine.mp3";

// 这一首一响就整页飘雪，放到别的歌雪就停
const BGM_SNOW = "assets/audio/bgm/09-christmas.mp3";

// 「事件」：不在日常轮播里，单独点才放（循环到手动关掉），各带一套特效
const BGM_EVENTS = [
  { id: "xmas", name: "圣诞", track: BGM_SNOW, tip: "圣诞夜：整页飘雪，跑道上的她换圣诞装" },
  { id: "wine", name: "朋友的酒", track: BGM_PARTY, tip: "朋友的酒：全场派对模式" },
];

let bgmAudio = null;
let bgmOn = false;
let bgmIdx = -1;
let bgmEventId = null; // 正在放的「事件」曲（圣诞 / 朋友的酒），不在日常轮播里
let bgmPlayToken = 0; // 播放代际计数，切歌/开关时自增
let bgmFailStreak = 0; // 连续失败次数（上限 8）

// 当前到底在放哪一首：事件曲不在 BGM_LIST 里，所以统一看 audio 的地址
function bgmTrack() {
  if (!bgmAudio || !bgmAudio.src) return "";
  const m = /assets\/audio\/bgm\/[^/?#]+/.exec(bgmAudio.src);
  return m ? m[0] : "";
}

// 只有「真的听到这首歌」才算：选中了但还没出声、被自动播放策略拦下、缓冲卡住、暂停了，都不算
function bgmAudible() {
  if (!bgmAudio || !bgmOn) return false;
  if (bgmTrack() !== BGM_PARTY) return false;
  if (bgmAudio.paused || bgmAudio.ended) return false;
  if (bgmAudio.readyState < 2) return false; // 还在缓冲，没声
  return bgmAudio.currentTime > 0;
}

// 切歌 / 暂停 / 放完 / 缓冲都要调一次
function syncParty() {
  const on = bgmAudible();
  if (on === partyOn) return;
  partyOn = on;
  document.body.classList.toggle("is-party", on);
  // 变身前后的素材不一样，切换时把 A/B 的轮换停掉 / 恢复
  if (on) {
    // 只留 BGM：正在响的音效、炫彩那一声、摸头语音，全部掐掉
    stopAllSound();
    try {
      specialAudio.pause();
      specialAudio.currentTime = 0;
    } catch {}
    try {
      if (psBusy) psRelease();
      psAudio.pause();
    } catch {}
  } else if (el.cornerGif) {
    // 变回小恶魔：重新开始 A/B 随机轮换（直接从当前这张继续，不用重贴）
    cornerSwitch();
  }
}

// 正序：01 → 02 → … → 09 → 回到 01，播完就接下一首，不随机跳
function bgmPickIndex() {
  if (BGM_LIST.length <= 1) return 0;
  return (bgmIdx + 1) % BGM_LIST.length;
}

/* ---------------- 下雪：只在「圣诞曲」真的响着的时候下 ---------------- */
let snowOn = false;
let snowBuilt = false;

function bgmSnowing() {
  if (!bgmAudio || !bgmOn) return false;
  if (bgmTrack() !== BGM_SNOW) return false;
  if (bgmAudio.paused || bgmAudio.ended) return false;
  if (bgmAudio.readyState < 2) return false; // 还在缓冲，先别下
  return bgmAudio.currentTime > 0;
}

function syncSnow() {
  const on = bgmSnowing();
  if (on === snowOn) return;
  snowOn = on;
  document.body.classList.toggle("is-snow", on);
  paintXmasRunners(on);
  if (on) warmXmas();
}

// 圣诞曲一响就把四帧 GIF 拉进缓存，第一只跑出来才不会空一下
let xmasWarmed = false;
function warmXmas() {
  if (xmasWarmed) return;
  xmasWarmed = true;
  const im = new Image();
  im.src = "assets/img/runner-xmas.gif";
}

// 已经在跑的那几只也要跟着换 / 换回来（嘉宾不换；开工时连异色一起收掉）
function paintXmasRunners(on) {
  document.querySelectorAll(".runner").forEach((node) => {
    if (node.classList.contains("runner--guest")) return;
    if (on) node.classList.remove("runner--rainbow");
    node.classList.toggle("runner--xmas", on);
  });
}

// 雪点是提前生成好一直挂着的，靠 body.is-snow 控制显隐和动画停走
function buildSnow() {
  if (snowBuilt || !el.snowfall) return;
  snowBuilt = true;
  const frag = document.createDocumentFragment();
  for (let i = 0; i < 110; i += 1) {
    const s = document.createElement("i");
    s.className = "snow";
    const size = 2.2 + Math.random() * 2.6; // 小颗粒：2.2 ~ 4.8px
    s.style.left = (Math.random() * 100).toFixed(2) + "%";
    s.style.width = size.toFixed(1) + "px";
    s.style.height = size.toFixed(1) + "px";
    s.style.opacity = (0.55 + Math.random() * 0.4).toFixed(2);
    s.style.setProperty("--drift", Math.round(Math.random() * 70 - 35) + "px");
    s.style.animationDuration = (7 + Math.random() * 9).toFixed(2) + "s";
    s.style.animationDelay = (-Math.random() * 16).toFixed(2) + "s"; // 负延迟：一开声就满屏
    frag.appendChild(s);
  }
  el.snowfall.appendChild(frag);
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
  syncParty();
  syncSnow();
  bgmSetUi(false);
  toast(BGM_ERR_MSG);
}

function bgmPlayNext(firstTime) {
  if (!bgmAudio) return;
  const token = ++bgmPlayToken;
  bgmIdx = bgmPickIndex();
  bgmEventId = null; // 一换歌就退出事件，回到日常轮播
  bgmAudio.loop = false;
  bgmAudio.src = BGM_LIST[bgmIdx];
  paintEventUi();
  syncParty(); // 轮到「干杯之歌」就进派对模式，换别的就退出
  syncSnow(); // 轮到圣诞曲就开始飘雪，换别的就停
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

function playEvent(ev) {
  if (!bgmAudio || !ev) return;
  bgmIdx = -1; // 事件曲不在轮播列表里
  bgmEventId = ev.id;
  bgmOn = true;
  bgmFailStreak = 0;
  bgmAudio.loop = true; // 事件曲循环放到手动关掉，免得特效自己断
  bgmAudio.src = ev.track;
  bgmSetUi(true);
  paintEventUi();
  syncParty();
  syncSnow();
  const token = ++bgmPlayToken;
  const p = bgmAudio.play();
  if (p && p.catch) {
    p.catch((err) => {
      if (token !== bgmPlayToken) return;
      if (bgmIsAbort(err)) return;
      bgmEventId = null;
      if (bgmAudio) bgmAudio.loop = false;
      paintEventUi();
      bgmFail();
    });
  }
}

function stopEvent() {
  if (!bgmAudio) return;
  bgmPlayToken += 1;
  bgmAudio.pause();
  bgmAudio.loop = false;
  bgmEventId = null;
  bgmOn = false;
  bgmSetUi(false);
  paintEventUi();
  syncParty();
  syncSnow();
}

function paintEventUi() {  if (el.eventMenu) {
    el.eventMenu.querySelectorAll("[data-event]").forEach((item) => {
      item.classList.toggle("is-active", item.dataset.event === bgmEventId);
    });
  }
  if (el.eventBtn) el.eventBtn.classList.toggle("is-on", !!bgmEventId);
}

function closeEventMenu() {
  if (!el.eventMenu) return;
  el.eventMenu.classList.remove("is-open");
  if (el.eventBtn) el.eventBtn.setAttribute("aria-expanded", "false");
}

/* ---------------- 打响指过场 ----------------
   开事件 / 换事件之前先来一下：全屏毛玻璃 + 一只手打响指 + 一声响指，
   响完才真正切歌。手套是「16 格横条」（15 帧动作 + 1 格收尾），
   由 CSS 的 steps(15) 逐格播，每次触发重挂一次动画就从第 1 格开始。 */
const SNAP_STRIP = "assets/img/snap-hand-strip.png";
const SNAP_PLAY = 600; // 15 格 × 40ms：播完正好停在最后一格（收势那一下）
const SNAP_HOLD = 0; // 动作一播完就走，不再原地定格（想留一下就把这里调大）
const SNAP_LEN = SNAP_PLAY + SNAP_HOLD; // 到这里就开始撤幕
const SNAP_CUE_AT = 300; // 手套播到第 9 帧（手弹开）的时刻
const SNAP_CUE = 0.665; // 实测这一帧是整段「啪」的最响处（前 0.57s 全静音），跳到这里正好落在手弹开上
const SNAP_LEAD = 20; // 声音比手套早 20ms 出发，抵掉播放器启动 + 输出的那一丁点延迟
const SNAP_OUT = 240; // 淡出 / 散焦
let snapBusy = false;
let snapAudio = null;
let snapStripPreload = null; // 序列图先解一遍，触发时不用等解码

// 建 / 复用那个音效元素。页面一进来就建好并 load，第一次点的时候已经缓冲好了，
// 这样才能一上来就把起点跳到「啪」那里。
function ensureSnapAudio() {
  if (!snapAudio) {
    snapAudio = new Audio("assets/audio/snap.mp3");
    snapAudio.preload = "auto";
    snapAudio.volume = clamp01(state.fx);
    try {
      snapAudio.load();
    } catch {}
  }
  return snapAudio;
}

function snapPlaySound() {
  if (!state.sound) return;
  const a = ensureSnapAudio();
  a.volume = clamp01(state.fx);
  // 跳过前面 0.57s 的静音，让「啪」正好落在手弹开那一下
  if (a.readyState >= 2) {
    try {
      a.currentTime = SNAP_CUE;
    } catch {}
  }
  const p = a.play();
  if (p && p.catch) p.catch(() => {});
}

function snapHandRestart() {
  if (!el.snapHand) return;
  const node = el.snapHand;
  // 取下动画 → 强制回流 → 再挂上：CSS 动画就会从第 1 格重新跑。
  // 这一步是同步的，不用等图、不用换地址，重复点多少次都是干净的第一帧。
  node.classList.remove("is-play");
  void node.offsetWidth;
  node.classList.add("is-play");
}

// 预热：过一会儿再偷偷拉，别占首屏
// 预热拆成两半：音效很小（51KB），事件一绑上就先拉，保证第一次点下来已经能 seek；
// 手套序列图 234KB，晚两秒再偷偷取，别跟首屏抢带宽。
function warmSnapAudio() {
  const a = ensureSnapAudio();
  if (a.readyState < 1) {
    try {
      a.load();
    } catch {}
  }
}

function warmSnapImage() {
  // 就一张 PNG：提前下好并解码，第一次触发时不用等。
  // 序列图不会像 APNG 那样「预热时先播完一轮」，所以可以放心预热。
  if (!snapStripPreload) {
    snapStripPreload = new Image();
    snapStripPreload.src = SNAP_STRIP;
  }
}

async function withSnap(fn) {
  if (snapBusy) return;
  if (reduceMotion) {
    fn();
    return;
  }
  const wait = (ms) => new Promise((r) => window.setTimeout(r, ms));
  snapBusy = true;
  // 幕布先落：点了就有反应，不等人
  document.body.classList.add("is-snap");
  snapHandRestart();
  // 等两帧，确认手的第一帧真的画上去了才起表——这样「手弹开」和响指才对得上。
  // 用 rAF 但不完全依赖它：页面在后台时 rAF 会停，那就用 120ms 的兜底，
  // 否则 snapBusy 会一直卡着，之后点事件全都没反应。
  await Promise.race([
    new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))),
    wait(120),
  ]);
  window.setTimeout(snapPlaySound, SNAP_CUE_AT - SNAP_LEAD);
  window.setTimeout(() => {
    document.body.classList.remove("is-snap");
    window.setTimeout(() => {
      snapBusy = false;
      fn();
    }, SNAP_OUT);
  }, SNAP_LEN);
}

function bindEvents() {
  if (!el.eventBtn || !el.eventMenu) return;
  el.eventBtn.addEventListener("click", (e) => {
    e.stopPropagation();
    const open = el.eventMenu.classList.toggle("is-open");
    el.eventBtn.setAttribute("aria-expanded", open ? "true" : "false");
    if (open) playOpenSound(); // 拉开选择面板时响一声（3s 内只响一次）
    paintEventUi();
  });
  el.eventMenu.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-event]");
    if (!btn) return;
    e.stopPropagation();
    const ev = BGM_EVENTS.find((it) => it.id === btn.dataset.event);
    if (!ev) return;
    closeEventMenu();
    if (bgmEventId === ev.id && bgmOn) {
      stopEvent(); // 再点一次同一个 = 关掉
      toast("事件结束");
      return;
    }
    withSnap(() => {
      playEvent(ev);
      playPickSound(); // 选定之后随机一句「好」
      toast(ev.tip);
    });
  });
  document.addEventListener("click", closeEventMenu);
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") closeEventMenu();
  });
  paintEventUi();
  // 音效立刻预热（很小），手套图晚两秒再取
  warmSnapAudio();
  window.setTimeout(warmSnapImage, 2600);
}

function bindBgm() {
  if (!el.bgmBtn) return;

  bgmAudio = new Audio();
  bgmAudio.volume = clamp01(state.bgm);
  bgmAudio.preload = "none";
  // 真的出声 / 停声 / 卡住，都要重新判断一次派对模式和下雪
  ["playing", "pause", "ended", "error", "waiting", "stalled", "seeked", "timeupdate"].forEach((ev) => {
    bgmAudio.addEventListener(ev, () => {
      syncParty();
      syncSnow();
    });
  });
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
      stopEvent(); // 停音乐（事件曲也一起收掉，特效跟着停）
      return;
    }
    // 第一次点才真正去拉文件（preload=none，不占首屏流量）
    bgmOn = true;
    bgmFailStreak = 0;
    bgmEventId = null; // 从日常音乐进来，先退出事件
    bgmAudio.loop = false;
    paintEventUi();
    if (!bgmAudio.src) {
      bgmIdx = bgmPickIndex();
      bgmAudio.src = BGM_LIST[bgmIdx];
    }
    syncParty();
    syncSnow();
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

/* ---------------- 深浅色（右上角那根拉绳） ----------------
   主题只落在 <html data-theme> 上，样式表里靠 html[data-theme="dark"] 覆盖那套变量；
   开局由 index.html <head> 的内联脚本先定好，这里只负责切换、图标和记忆。 */
const THEME_KEY = "mycorner.theme";
const THEME_COLOR = { light: "#fff7f9", dark: "#140e17" };

function readTheme() {
  return document.documentElement.getAttribute("data-theme") === "dark" ? "dark" : "light";
}

function paintTheme(mode) {
  const dark = mode === "dark";
  document.documentElement.setAttribute("data-theme", dark ? "dark" : "light");
  if (el.themeMeta) {
    el.themeMeta.setAttribute("content", dark ? THEME_COLOR.dark : THEME_COLOR.light);
  }
  if (el.themeCord) {
    el.themeCord.setAttribute("aria-checked", dark ? "true" : "false");
    el.themeCord.title = dark ? "拉一下换回白天" : "拉一下换成夜晚";
  }
}

function setTheme(mode, remember = true) {
  paintTheme(mode);
  if (!remember) return;
  try {
    localStorage.setItem(THEME_KEY, mode);
  } catch {
    /* 无痕模式下存不进去，这次切换照样生效 */
  }
}

/* 拉绳：点一下就「拽一下」——绳子往下一沉再弹回，只有上下、没有左右甩；
   拽的同时换主题，并响一声开关的「嘎哒」（用的是 assets/audio/cord.mp3）。
   这段音效原来前面有 0.118 秒空白、后面 0.7 秒是静音，现在已裁成 0.2 秒的干货，
   点下去立刻响；两个实例轮着用，谁也不 pause 掉谁，连点也不会吞声。 */
const cordAudios = [
  new Audio("assets/audio/cord.mp3?v=2"),
  new Audio("assets/audio/cord.mp3?v=2"),
];
cordAudios.forEach((a) => {
  a.preload = "auto";
});
let cordTurn = 0;

/* 拉灯那一下：直接放这一小段音频，连点也每次都从头响；
   音量跟「音效」滑条走，总开关关掉就不响。 */
function playCordSound() {
  if (!state.sound) return;
  const gain = clamp01(state.fx);
  if (gain <= 0.01) return;

  // 优先挑一个闲着的；两个都还在响就轮过去，谁也不打断谁
  const idle = cordAudios.find((a) => a.paused);
  const a = idle || cordAudios[cordTurn];
  cordTurn = 1 - cordAudios.indexOf(a);

  const fire = (node) => {
    node.volume = gain;
    try {
      node.currentTime = 0;
    } catch {
      /* 还没解码完，直接播也一样能出声 */
    }
    const p = node.play();
    if (p && p.catch) {
      // 极少数情况这次 play 被打断（切页、换音频设备），换另一个实例补一声
      p.catch(() => {
        const b = cordAudios.find((x) => x !== node);
        if (!b) return;
        b.volume = gain;
        const q = b.play();
        if (q && q.catch) q.catch(() => {});
      });
    }
  };

  fire(a);
}

function bindTheme() {
  paintTheme(readTheme());

  const btn = el.themeCord;
  if (!btn) return;

  // 一次点击 = 拽一下：动画靠 CSS 的 cordYank，这里只负责切主题、出声、重播动画
  btn.addEventListener("click", () => {
    setTheme(readTheme() === "dark" ? "light" : "dark");
    playCordSound();
    btn.classList.remove("is-yank");
    void btn.offsetWidth; // 强制回流，连点也能每次都从头播
    btn.classList.add("is-yank");
  });

  btn.addEventListener("animationend", () => btn.classList.remove("is-yank"));
}

/* ---------------- 右上角的 create：下载这一站的源码包 ---------------- */
/* create 按钮下载哪个文件，三种放法任选一种，改这一行就行：
   1) 放仓库的 download 文件夹（默认，同源最快）：
      "download/jiugui-land.zip"
   2) 直接放仓库根目录：
      "jiugui-land.zip"
   3) 放 GitHub Releases（跨站也会直接下载，不依赖 Pages）：
      "https://github.com/<用户名>/<仓库>/releases/latest/download/jiugui-land.zip" */
const CREATE_ZIP = "download/jiugui-land.zip";

function bindCreate() {
  if (!el.btnCreate) return;

  el.btnCreate.addEventListener("click", () => {
    // 用一个临时 <a download> 触发下载，免得浏览器把 zip 当网页打开
    const a = document.createElement("a");
    a.href = CREATE_ZIP;
    a.download = "jiugui-land.zip";
    a.style.display = "none";
    document.body.appendChild(a);
    a.click();
    a.remove();
    toast("源码包下载中…");
  });
}

/* ---------------- 右上角的公告：内容读根目录的 notice.txt ----------------
   改公告只改 notice.txt，不用动代码。txt 里换行、空行都会原样显示，
   想分段就多敲几个回车。 */
const NOTICE_TXT = "notice.txt";
let noticeCache = null; // 读成功一次就记住，再开不用重新请求

async function loadNotice() {
  if (noticeCache !== null) return noticeCache;
  // 带时间戳 + no-store：改完 notice.txt 刷新一下就一定是新的，不吃浏览器缓存
  const res = await fetch(`${NOTICE_TXT}?t=${Date.now()}`, { cache: "no-store" });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const text = (await res.text()).replace(/\r\n/g, "\n").trim();
  noticeCache = text;
  return text;
}

function paintNotice(text) {
  if (!el.noticeBody) return;
  el.noticeBody.textContent = "";
  if (!text) {
    const p = document.createElement("p");
    p.className = "notice__hint";
    p.textContent = "暂无公告。";
    el.noticeBody.appendChild(p);
    return;
  }
  // 用 textContent 而不是 innerHTML：txt 里写了 < > 也只会当文字显示
  const pre = document.createElement("div");
  pre.className = "notice__text";
  pre.textContent = text;
  el.noticeBody.appendChild(pre);
}

function bindNotice() {
  if (!el.btnNotice || !el.noticeDialog) return;

  el.btnNotice.addEventListener("click", async () => {
    el.noticeDialog.showModal();
    if (noticeCache === null && el.noticeBody) {
      el.noticeBody.innerHTML = '<p class="notice__hint">加载中…</p>';
    }
    try {
      paintNotice(await loadNotice());
    } catch (err) {
      noticeCache = null;
      if (!el.noticeBody) return;
      // 双击 index.html（file://）时浏览器一律禁止脚本读本地文件，这不是 txt 写错了
      if (location.protocol === "file:") {
        el.noticeBody.innerHTML =
          '<p class="notice__hint">双击打开的页面读不了本地 txt（浏览器的安全限制）。<br />换成 http 打开就能显示：在本目录运行 python -m http.server，再访问 127.0.0.1:8000；部署到线上也正常。</p>';
      } else {
        el.noticeBody.innerHTML = '<p class="notice__hint">公告没读到：确认根目录有 notice.txt（扩展名别变成 notice.txt.txt，编码用 UTF-8）</p>';
      }
    }
  });
}

/* ---------------- 设定里的「全屏」：等于帮你按一下 F11 ---------------- */
function bindFullscreen() {
  const btn = el.btnFullscreen;
  if (!btn || !document.documentElement.requestFullscreen) return;

  const sync = () => {
    btn.textContent = document.fullscreenElement ? "退出全屏" : "全屏";
  };

  btn.addEventListener("click", async () => {
    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen();
      } else {
        await document.documentElement.requestFullscreen();
      }
    } catch {
      toast("这个浏览器不让网页全屏，直接按 F11 也行");
    }
    sync();
  });

  document.addEventListener("fullscreenchange", sync);
  sync();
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
  bindAuto();
  bindBgm();
  bindEvents();
  buildSnow();
  bindTheme();
  vizBuild();
  vizStart();
  applyVolumes();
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



