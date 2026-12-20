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
  viz: true,
  // 三路音量，各自 0–1；背景音乐默认 0.45（原来写死的 BGM_VOLUME）
  voice: 1,
  bgm: 0.45,
  fx: 1,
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
  btnCreate: $("#btnCreate"),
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
  themeCord: $("#themeCord"),
  themeMeta: document.querySelector('meta[name="theme-color"]'),
  vols: $(".vols"),
  volVoice: $("#volVoice"),
  volVoiceNum: $("#volVoiceNum"),
  volBgm: $("#volBgm"),
  volBgmNum: $("#volBgmNum"),
  volFx: $("#volFx"),
  volFxNum: $("#volFxNum"),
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
let partyOn = false; // 派对模式（正在放「干杯之歌」）：其他声音全部让路，只留 BGM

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

    // 特邀嘉宾：走自己的 guest.mp3
    if (kind === "guest") {
      const g = guestProto.cloneNode();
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
  cordAudio.volume = fx;
  liveCommon.forEach((a) => {
    a.volume = fx;
  });

  psAudio.volume = voice;

  if (bgmAudio) bgmAudio.volume = bgm;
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

/* ---------------- 跑道上的节奏条：真正的音频频谱（Canvas 2D + 离线分析） ---------------- */
/* 播放音乐时，把同一首 mp3 再 fetch 一份，用 OfflineAudioContext.decodeAudioData() 解码后，
   在后台分片做 1024 点 FFT（每秒 30 帧），压成 40 条对数频段的 Uint8Array 包络并缓存；
   播放时只按 bgmAudio.currentTime 查表 + 线性插值到 60fps，所以播放链路完全没碰 Web Audio
   （不接 createMediaElementSource，不会静音/卡顿），运行期也没有 FFT 开销。
   没放音乐（或当前歌还没分析完）时，回到原来那条轻呼吸待机波；设置里的「节奏动画」开关继续管 state.viz。 */
const VIZ_BARS = 40;
const VIZ_IDLE = 0.12; // 没音乐时的底线高度
const VIZ_DPR_MAX = 2; // 高分屏最多按 2 倍分辨率画，足够清晰又不多耗性能
const VIZ_LEVELS = 128; // 高度图集分 128 档，每帧直接 1:1 拷贝柱子，不再逐根缩放
const VIZ_ANALYSIS_FPS = 30; // 离线分析帧率，播放时插值到 60fps
const VIZ_FFT_SIZE = 1024; // FFT 点数
const VIZ_BAND_LOW = 55; // 第一条频段从 55Hz 开始
const VIZ_BAND_HIGH = 16000; // 最后一条频段封顶 16kHz（实际还会受采样率奈奎斯特限制）
const VIZ_ANALYSIS_CHUNK = 24; // 每算这么多帧让一次主线程，避免分析时卡住页面

const VIZ_THEME = {
  light: ["rgba(201, 112, 152, 0.28)", "rgba(214, 122, 162, 0.62)", "rgba(233, 148, 186, 0.86)"],
  dark: ["rgba(201, 112, 152, 0.26)", "rgba(226, 138, 178, 0.62)", "rgba(255, 174, 208, 0.90)"],
};

let vizCanvas = null;
let vizCtx = null;
let vizSprite = null;
let vizSpriteKey = "";
let vizRaf = 0;
let vizRo = null;
let vizDpr = 1;
let vizBarPx = 8;
let vizGapPx = 4;
let vizStartPx = 0;
let vizLoadingUrl = "";
let vizAbort = null;
let vizFailed = null;
const vizCache = new Map(); // url -> { fps, frames, duration, data: Uint8Array }
const vizLevels = new Float32Array(VIZ_BARS);

function vizAbortError() {
  try {
    return new DOMException("Aborted", "AbortError");
  } catch (e) {
    const err = new Error("Aborted");
    err.name = "AbortError";
    return err;
  }
}

// 零延迟让出主线程（比 setTimeout(0) 少一次 4ms 的钳制，分析时页面动画不卡）
let vizYieldChannel = null;
const vizYieldQueue = [];
function vizYield() {
  return new Promise((resolve) => {
    if (!vizYieldChannel && typeof MessageChannel === "function") {
      vizYieldChannel = new MessageChannel();
      vizYieldChannel.port1.onmessage = () => {
        const next = vizYieldQueue.shift();
        if (next) next();
      };
    }
    if (vizYieldChannel) {
      vizYieldQueue.push(resolve);
      vizYieldChannel.port2.postMessage(0);
      return;
    }
    setTimeout(resolve, 0);
  });
}

// 只借 OfflineAudioContext 做 decodeAudioData：它不参与播放，也不会像
// createMediaElementSource 那样把 <audio> 的出声链路接管走。
// 统一按 22.05kHz 解码：前七首本来就是 22.05kHz 单声道，不会重采样；
// 第八首会降到 22.05kHz，40 条柱子覆盖到约 10kHz 已经够用，内存和解码都省一半。
function vizDecodeAudio(arrayBuffer) {
  const OAC = window.OfflineAudioContext || window.webkitOfflineAudioContext;
  if (OAC) {
    try {
      return new OAC(1, 1, 22050).decodeAudioData(arrayBuffer);
    } catch (e) {}
  }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (AC) return new AC().decodeAudioData(arrayBuffer);
  return Promise.reject(new Error("decodeAudioData unavailable"));
}

function vizFftPlan(n) {
  const bits = Math.round(Math.log2(n));
  const rev = new Uint16Array(n);
  for (let i = 0; i < n; i += 1) {
    let x = i;
    let r = 0;
    for (let b = 0; b < bits; b += 1) {
      r = (r << 1) | (x & 1);
      x >>= 1;
    }
    rev[i] = r;
  }
  const half = n >> 1;
  const cos = new Float32Array(half);
  const sin = new Float32Array(half);
  for (let i = 0; i < half; i += 1) {
    const a = (Math.PI * 2 * i) / n;
    cos[i] = Math.cos(a);
    sin[i] = Math.sin(a);
  }
  const win = new Float32Array(n);
  for (let i = 0; i < n; i += 1) win[i] = 0.5 - 0.5 * Math.cos((Math.PI * 2 * i) / (n - 1));
  return { n, rev, cos, sin, win };
}

// 原地 radix-2 FFT
function vizFft(re, im, plan) {
  const n = plan.n;
  const rev = plan.rev;
  const cos = plan.cos;
  const sin = plan.sin;
  for (let i = 0; i < n; i += 1) {
    const j = rev[i];
    if (j > i) {
      const tr = re[i];
      re[i] = re[j];
      re[j] = tr;
      const ti = im[i];
      im[i] = im[j];
      im[j] = ti;
    }
  }
  for (let size = 2; size <= n; size <<= 1) {
    const half = size >> 1;
    const step = n / size;
    for (let i = 0; i < n; i += size) {
      for (let j = 0, k = 0; j < half; j += 1, k += step) {
        const c = cos[k];
        const s = sin[k];
        const ri = re[i + j + half];
        const ii = im[i + j + half];
        const tr = ri * c + ii * s;
        const ti = ii * c - ri * s;
        const ur = re[i + j];
        const ui = im[i + j];
        re[i + j] = ur + tr;
        im[i + j] = ui + ti;
        re[i + j + half] = ur - tr;
        im[i + j + half] = ui - ti;
      }
    }
  }
}

// 40 条对数频段：55Hz → min(16kHz, 采样率/2 × 0.92)
function vizBandRanges(sampleRate, fftSize) {
  const half = fftSize >> 1;
  const binHz = sampleRate / fftSize;
  const high = Math.min(VIZ_BAND_HIGH, (sampleRate / 2) * 0.92);
  const ratio = Math.pow(high / VIZ_BAND_LOW, 1 / VIZ_BARS);
  const ranges = new Uint16Array(VIZ_BARS * 2);
  for (let b = 0; b < VIZ_BARS; b += 1) {
    const f1 = VIZ_BAND_LOW * Math.pow(ratio, b);
    const f2 = VIZ_BAND_LOW * Math.pow(ratio, b + 1);
    const k1 = Math.max(1, Math.round(f1 / binHz));
    const k2 = Math.max(k1, Math.min(half, Math.round(f2 / binHz)));
    ranges[b * 2] = k1;
    ranges[b * 2 + 1] = k2;
  }
  return ranges;
}

// 离线分析一首歌：fetch 同一份文件 → 解码 → 30fps 逐帧 FFT → 40 频段包络（Uint8Array）
// 只保留压缩后的包络（75 秒约 90KB），解码后的 AudioBuffer 用完即弃。
async function vizAnalyzeTrack(url, signal) {
  const check = () => {
    if (signal && signal.aborted) throw vizAbortError();
  };
  const res = await fetch(url, signal ? { signal, cache: "force-cache" } : { cache: "force-cache" });
  if (!res.ok) throw new Error("HTTP " + res.status);
  const raw = await res.arrayBuffer();
  check();
  const buffer = await vizDecodeAudio(raw);
  check();

  const sr = buffer.sampleRate;
  const len = buffer.length;
  const dur = buffer.duration;
  const frames = Math.max(1, Math.ceil(dur * VIZ_ANALYSIS_FPS));
  const plan = vizFftPlan(VIZ_FFT_SIZE);
  const ranges = vizBandRanges(sr, VIZ_FFT_SIZE);
  const half = VIZ_FFT_SIZE >> 1;
  const win = plan.win;
  const re = new Float32Array(VIZ_FFT_SIZE);
  const im = new Float32Array(VIZ_FFT_SIZE);
  const left = buffer.getChannelData(0);
  const right = buffer.numberOfChannels > 1 ? buffer.getChannelData(1) : null;
  const rawBands = new Float32Array(frames * VIZ_BARS);
  const hop = sr / VIZ_ANALYSIS_FPS;

  for (let f = 0; f < frames; f += 1) {
    const start = Math.round(f * hop) - half;
    for (let i = 0; i < VIZ_FFT_SIZE; i += 1) {
      const idx = start + i;
      let s = 0;
      if (idx >= 0 && idx < len) s = right ? (left[idx] + right[idx]) * 0.5 : left[idx];
      re[i] = s * win[i];
      im[i] = 0;
    }
    vizFft(re, im, plan);
    const row = f * VIZ_BARS;
    for (let b = 0; b < VIZ_BARS; b += 1) {
      const k1 = ranges[b * 2];
      const k2 = ranges[b * 2 + 1];
      let sum = 0;
      for (let k = k1; k <= k2; k += 1) {
        const x = re[k];
        const y = im[k];
        sum += x * x + y * y;
      }
      rawBands[row + b] = Math.log1p(Math.sqrt(sum / (k2 - k1 + 1)));
    }
    if ((f + 1) % VIZ_ANALYSIS_CHUNK === 0) {
      await vizYield();
      check();
    }
  }

  // 每根柱子按自己在整首歌里的 p12~p96 归一化，避免低频太高压掉高频
  const bandBuf = new Float32Array(frames);
  const sorted = new Float32Array(frames);
  const norm = new Float32Array(frames * VIZ_BARS);
  for (let b = 0; b < VIZ_BARS; b += 1) {
    for (let f = 0; f < frames; f += 1) bandBuf[f] = rawBands[f * VIZ_BARS + b];
    sorted.set(bandBuf);
    sorted.sort();
    const lo = sorted[Math.floor((frames - 1) * 0.12)];
    const hi = sorted[Math.floor((frames - 1) * 0.96)];
    const span = hi - lo;
    for (let f = 0; f < frames; f += 1) {
      let v = span > 0.02 ? (bandBuf[f] - lo) / span : 0;
      if (v < 0) v = 0;
      else if (v > 1) v = 1;
      norm[f * VIZ_BARS + b] = v;
    }
  }

  // 30fps 下做一次"快起慢落"的平滑，播放时再插值到 60fps，柱子不会抖成噪点
  const data = new Uint8Array(frames * VIZ_BARS);
  for (let b = 0; b < VIZ_BARS; b += 1) {
    let smooth = 0;
    for (let f = 0; f < frames; f += 1) {
      const target = norm[f * VIZ_BARS + b];
      smooth = target > smooth ? smooth + (target - smooth) * 0.62 : smooth + (target - smooth) * 0.14;
      const clamped = smooth < 0 ? 0 : smooth > 1 ? 1 : smooth;
      data[f * VIZ_BARS + b] = Math.round(Math.pow(clamped, 0.85) * 255);
    }
  }

  return { url, fps: VIZ_ANALYSIS_FPS, frames, duration: dur, data };
}

// 切歌时只分析「当前这首」：新请求会中止上一首还没算完的分析，避免连点换歌时白算
function vizPreloadTrack(url) {
  if (!url || !state.viz) return;
  if (vizCache.has(url)) return;
  if (vizFailed && vizFailed.has(url)) return;
  if (vizLoadingUrl === url) return;
  if (vizAbort) vizAbort.abort();

  const ctrl = new AbortController();
  vizAbort = ctrl;
  vizLoadingUrl = url;
  vizAnalyzeTrack(url, ctrl.signal)
    .then((data) => {
      vizCache.set(url, data);
    })
    .catch((err) => {
      if (err && err.name === "AbortError") return;
      if (!vizFailed) vizFailed = new Set();
      vizFailed.add(url);
    })
    .finally(() => {
      if (vizAbort === ctrl) vizAbort = null;
      if (vizLoadingUrl === url) vizLoadingUrl = "";
    });
}

// 把一根满高的圆角渐变柱先画成小图，再按 128 档高度预渲染成一张横向图集；
// 每帧只从图集里裁一档 1:1 贴上去，没有缩放开销。
function vizBuildSprite() {
  if (!vizCanvas || !vizCanvas.width || !vizCanvas.height) return;
  const theme = readTheme() === "dark" ? "dark" : "light";
  const H = vizCanvas.height;
  const key = `${vizBarPx}x${H}:${theme}:${VIZ_LEVELS}`;
  if (vizSprite && vizSpriteKey === key) return;
  vizSpriteKey = key;

  // 1) 单根满高柱子（胶囊圆角 + 从下到上的粉色渐变）
  const one = document.createElement("canvas");
  one.width = vizBarPx;
  one.height = H;
  const octx = one.getContext("2d");
  const colors = VIZ_THEME[theme];
  const grad = octx.createLinearGradient(0, H, 0, 0);
  grad.addColorStop(0, colors[0]);
  grad.addColorStop(0.46, colors[1]);
  grad.addColorStop(1, colors[2]);
  const r = Math.min(vizBarPx / 2, H / 2);
  octx.beginPath();
  octx.moveTo(r, 0);
  octx.lineTo(vizBarPx - r, 0);
  octx.quadraticCurveTo(vizBarPx, 0, vizBarPx, r);
  octx.lineTo(vizBarPx, H - r);
  octx.quadraticCurveTo(vizBarPx, H, vizBarPx - r, H);
  octx.lineTo(r, H);
  octx.quadraticCurveTo(0, H, 0, H - r);
  octx.lineTo(0, r);
  octx.quadraticCurveTo(0, 0, r, 0);
  octx.closePath();
  octx.fillStyle = grad;
  octx.globalAlpha = 0.58;
  octx.fill();

  // 2) 128 档高度图集：第 l 格是高度为 l/128 的柱子，底部对齐
  const atlas = document.createElement("canvas");
  atlas.width = vizBarPx * VIZ_LEVELS;
  atlas.height = H;
  const actx = atlas.getContext("2d");
  for (let l = 1; l <= VIZ_LEVELS; l += 1) {
    const bh = Math.max(1, Math.round((l / VIZ_LEVELS) * H));
    actx.drawImage(one, (l - 1) * vizBarPx, H - bh, vizBarPx, bh);
  }
  vizSprite = atlas;
}

// 只在尺寸变化时调用（ResizeObserver / resize），不在每帧里读布局
function vizResize() {
  if (!vizCanvas) return;
  const w = Math.max(1, Math.round(vizCanvas.clientWidth));
  const h = Math.max(1, Math.round(vizCanvas.clientHeight));
  const dpr = Math.min(window.devicePixelRatio || 1, VIZ_DPR_MAX);
  const pxW = Math.round(w * dpr);
  const pxH = Math.round(h * dpr);
  if (vizCanvas.width !== pxW || vizCanvas.height !== pxH) {
    vizCanvas.width = pxW;
    vizCanvas.height = pxH;
  }
  vizDpr = dpr;

  const gap = Math.max(3, Math.min(7, window.innerWidth * 0.005)); // 同 CSS clamp(3px, 0.5vw, 7px)
  vizGapPx = gap * dpr;
  vizBarPx = Math.max(2, Math.round(Math.min(8, Math.max(2, (w - gap * (VIZ_BARS - 1)) / VIZ_BARS)) * dpr));
  const total = vizBarPx * VIZ_BARS + vizGapPx * (VIZ_BARS - 1);
  vizStartPx = (pxW - total) / 2;

  vizBuildSprite();
  vizPaint();
}

function vizPaint() {
  if (!vizCtx || !vizSprite) return;
  const H = vizCanvas.height;
  vizCtx.clearRect(0, 0, vizCanvas.width, H);
  let x = vizStartPx;
  for (let i = 0; i < VIZ_BARS; i += 1) {
    const l = Math.max(1, Math.min(VIZ_LEVELS, Math.round(vizLevels[i] * VIZ_LEVELS)));
    const bh = Math.max(1, Math.round((l / VIZ_LEVELS) * H));
    // 不缩放：从图集里直接裁出这一档高度，1:1 拷贝到画布上
    vizCtx.drawImage(vizSprite, (l - 1) * vizBarPx, H - bh, vizBarPx, bh, x, H - bh, vizBarPx, bh);
    x += vizBarPx + vizGapPx;
  }
}

function vizPaintIdle() {
  for (let i = 0; i < VIZ_BARS; i += 1) vizLevels[i] = VIZ_IDLE;
  vizPaint();
}

function vizStep(now) {
  vizRaf = 0;
  if (!vizCanvas || !state.viz) return;

  const playing = !!(bgmOn && bgmAudio && !bgmAudio.paused && !bgmAudio.ended && bgmAudio.readyState >= 2);
  const url = bgmIdx >= 0 ? BGM_LIST[bgmIdx] : "";
  const track = playing && url ? vizCache.get(url) : null;

  if (track) {
    // 真实频谱：按 currentTime 从 30fps 包络里取相邻两帧，插值到 60fps
    const pos = Math.min(track.frames - 1, Math.max(0, bgmAudio.currentTime * track.fps));
    const i0 = Math.floor(pos);
    const i1 = Math.min(track.frames - 1, i0 + 1);
    const mix = pos - i0;
    const row0 = i0 * VIZ_BARS;
    const row1 = i1 * VIZ_BARS;
    const data = track.data;
    for (let i = 0; i < VIZ_BARS; i += 1) {
      const a = data[row0 + i];
      const b = data[row1 + i];
      const u = (a + (b - a) * mix) / 255;
      const v = Math.pow(u, 0.85);
      vizLevels[i] = VIZ_IDLE + v * (1 - VIZ_IDLE) * 0.97; // 留 3% 顶，别被容器裁成平头
    }
  } else {
    // 待机（没放歌 / 正在分析 / 暂停）：跟原来一样的轻呼吸波，60fps 一直在动
    const t = now * 0.001;
    for (let i = 0; i < VIZ_BARS; i += 1) {
      const target = VIZ_IDLE * (0.62 + 0.38 * Math.sin(t * 1.4 + i * 0.42));
      const cur = vizLevels[i];
      vizLevels[i] = target > cur ? cur + (target - cur) * 0.55 : cur * 0.88;
    }
  }

  vizPaint();
  if (state.viz) vizRaf = requestAnimationFrame(vizStep);
}

function vizSync() {
  if (!vizCanvas || !vizCtx) return;
  if (!state.viz) {
    if (vizRaf) cancelAnimationFrame(vizRaf);
    vizRaf = 0;
    vizCanvas.classList.add("is-off");
    return;
  }
  vizCanvas.classList.remove("is-off");
  vizResize();
  // 只给「正在响」的这首做分析：暂停/出错/切歌路上（readyState 还没到 2）都不去拉文件，避免白跑请求
  const playing = !!(bgmOn && bgmAudio && !bgmAudio.paused && !bgmAudio.ended && bgmAudio.readyState >= 2);
  const url = playing && bgmIdx >= 0 ? BGM_LIST[bgmIdx] : "";
  if (url && !vizCache.has(url) && !(vizFailed && vizFailed.has(url))) vizPreloadTrack(url);
  if (reduceMotion) {
    if (vizRaf) cancelAnimationFrame(vizRaf);
    vizRaf = 0;
    vizPaintIdle();
    return;
  }
  if (!vizRaf) vizRaf = requestAnimationFrame(vizStep);
}

function vizRefreshTheme() {
  if (!vizCanvas) return;
  vizSprite = null;
  vizSpriteKey = "";
  vizBuildSprite();
  vizPaint();
}

function vizInit() {
  if (!el.stageViz) return;
  vizCanvas = el.stageViz;
  vizCtx = vizCanvas.getContext("2d");
  if (!vizCtx) return;

  for (let i = 0; i < VIZ_BARS; i += 1) vizLevels[i] = VIZ_IDLE;

  if (window.ResizeObserver) {
    vizRo = new ResizeObserver(() => vizResize());
    vizRo.observe(vizCanvas);
  }
  window.addEventListener("resize", vizResize);
  // 音乐开始 / 暂停 / 放完 / 出错时重新判断：播放时用真实频谱，停歌就回待机波
  if (bgmAudio) {
    ["playing", "pause", "ended", "error"].forEach((ev) => bgmAudio.addEventListener(ev, vizSync));
  }
  vizSync();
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
function paintVol(input, num, percent) {
  if (!input) return;
  const p = Math.max(0, Math.min(100, Math.round(percent)));
  input.value = p;
  input.style.setProperty("--fill", p + "%");
  input.setAttribute("aria-valuetext", p + "%");
  if (num) num.textContent = p === 0 ? "静音" : p + "%";
  input.classList.toggle("is-zero", p === 0);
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

  if (el.optViz) {
    el.optViz.addEventListener("change", () => {
      state.viz = el.optViz.checked;
      saveState();
      vizSync();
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

  el.btnReset.addEventListener("click", () => {
    if (!window.confirm(`确定要把 ${state.count.toLocaleString("zh-CN")} 次的记录清零吗？`)) return;
    state.count = 0;
    saveState();
    renderCount();
    speakOn(spawnRun(), "诶，账归零了？");
  });

  $("#btnSettings").addEventListener("click", () => el.settingsDialog.showModal());
  bindCreate();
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

/* ---------------- 背景音乐（左下角的录音机）：八首随机轮播 ---------------- */
// 原曲是 48kHz / 24bit / 双声道的大 wav（20–40MB 一首）。
// 前七首仓库里放的是裁过的版本：每首 75 秒、混成单声道、22.05kHz，再编成 96kbps 的 mp3，
// 一首 0.88MB 左右（原来的 wav 一首 3MB，七首要 22MB，首屏会明显拖慢）。
// 第八首 Friends' Wine 是完整版原曲（约 3 分钟），所以它明显大一些——只在轮到它时才下载。
// 播放顺序是正序 01 → 08 → 01，播完自动接下一首。
// 想换成完整版：把下面的路径改成你自己的文件即可（wav / mp3 / m4a 都认）。
const BGM_LIST = [
  "assets/audio/bgm/01-welcome-shot.mp3",
  "assets/audio/bgm/02-delirium.mp3",
  "assets/audio/bgm/03-velvet-wake.mp3",
  "assets/audio/bgm/04-daydream.mp3",
  "assets/audio/bgm/05-grace.mp3",
  "assets/audio/bgm/06-omen.mp3",
  "assets/audio/bgm/07-damnation.mp3",
  "assets/audio/bgm/08-friends-wine.mp3",
];
const BGM_VOLUME = 0.45; // 只作默认值参考：真正的音量在设置的「音乐」滑条里（state.bgm）
const BGM_ERR_MSG = "音乐没加载出来，看看 assets/audio/bgm/ 里的文件还在不在";

// 这一首一响，页面就进「派对模式」：跑道上那群一直 Q 弹拉大（不管有没有人摸），
// 右下角那只只换形态不蹦。一直持续到这首放完（或关掉音乐）。
const BGM_PARTY = "assets/audio/bgm/08-friends-wine.mp3";

let bgmAudio = null;
let bgmOn = false;
let bgmIdx = -1;
let bgmPlayToken = 0; // 播放代际计数，切歌/开关时自增
let bgmFailStreak = 0; // 连续失败次数（上限 8）

// 只有「真的听到这首歌」才算：选中了但还没出声、被自动播放策略拦下、缓冲卡住、暂停了，都不算
function bgmAudible() {
  if (!bgmAudio || !bgmOn || bgmIdx < 0) return false;
  if (BGM_LIST[bgmIdx] !== BGM_PARTY) return false;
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

// 正序：01 → 02 → … → 08 → 回到 01，播完就接下一首，不随机跳
function bgmPickIndex() {
  if (BGM_LIST.length <= 1) return 0;
  return (bgmIdx + 1) % BGM_LIST.length;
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
  bgmSetUi(false);
  toast(BGM_ERR_MSG);
}

function bgmPlayNext(firstTime) {
  if (!bgmAudio) return;
  const token = ++bgmPlayToken;
  bgmIdx = bgmPickIndex();
  bgmAudio.src = BGM_LIST[bgmIdx];
  syncParty(); // 轮到「干杯之歌」就进派对模式，换别的就退出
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
  bgmAudio.volume = clamp01(state.bgm);
  bgmAudio.preload = "none";
  // 真的出声 / 停声 / 卡住，都要重新判断一次派对模式
  ["playing", "pause", "ended", "error", "waiting", "stalled", "seeked", "timeupdate"].forEach((ev) => {
    bgmAudio.addEventListener(ev, syncParty);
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
      bgmPlayToken += 1; // 吊销旧的 play
      bgmAudio.pause();
      bgmOn = false;
      syncParty(); // 关掉音乐，派对模式一起停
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
    syncParty();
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
   拽的同时换主题，并响一声开关的「嘎哒」（用的是 assets/audio/cord.mp3）。 */
const cordAudio = new Audio("assets/audio/cord.mp3");
cordAudio.preload = "auto";

/* 拉灯那一下：直接放这一小段音频，连点也每次都从头响；
   音量跟「音效」滑条走，总开关关掉就不响。 */
function playCordSound() {
  if (!state.sound) return;
  const gain = clamp01(state.fx);
  if (gain <= 0.01) return;

  cordAudio.volume = gain;
  try {
    cordAudio.pause();
    cordAudio.currentTime = 0;
  } catch {
    /* 还没解码完，直接播也一样能出声 */
  }

  const p = cordAudio.play();
  if (p && p.catch) p.catch(() => {});
}

function bindTheme() {
  paintTheme(readTheme());

  const btn = el.themeCord;
  if (!btn) return;

  // 一次点击 = 拽一下：动画靠 CSS 的 cordYank，这里只负责切主题、出声、重播动画
  btn.addEventListener("click", () => {
    setTheme(readTheme() === "dark" ? "light" : "dark");
    vizRefreshTheme();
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
  bindTheme();
  vizInit();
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
  viz: { analyze: vizAnalyzeTrack, preload: vizPreloadTrack, cache: vizCache },
};
