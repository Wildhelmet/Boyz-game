// Lyd: alle lydeffekter og musikken laves direkte i browseren (Web Audio),
// så der ikke skal bruges lydfiler. Lyden starter ved første tryk
// (telefoner tillader ikke lyd, før man har rørt skærmen).

const SLUKKET_NOEGLE = "boyz.lydSlukket";

let ctx = null;
let hoved = null;     // samlet lydstyrke (til mute)
let musikBus = null;
let stoejBuffer = null;
let slukket = false;
try { slukket = localStorage.getItem(SLUKKET_NOEGLE) === "1"; } catch (e) { /* */ }

// iPhone: spil lyden som "medie", så den også høres når ringer-knappen
// står på lydløs (Safari 16.4+).
try { if (navigator.audioSession) navigator.audioSession.type = "playback"; } catch (e) { /* */ }

// iPhone kræver, at lyden "låses op" inde i selve trykket: genoptag
// lyd-motoren og afspil en lille stille lyd.
function laasOp() {
  if (!ctx) return;
  if (ctx.state !== "running") ctx.resume().catch(() => {});
  try {
    const b = ctx.createBuffer(1, 1, 22050);
    const k = ctx.createBufferSource();
    k.buffer = b;
    k.connect(ctx.destination);
    k.start(0);
  } catch (e) { /* */ }
}

function start() {
  if (ctx) return laasOp();
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  ctx = new AC();
  laasOp();
  hoved = ctx.createGain();
  hoved.gain.value = slukket ? 0 : 0.9;
  hoved.connect(ctx.destination);
  musikBus = ctx.createGain();
  musikBus.gain.value = musikTil ? 0.16 : 0;
  musikBus.connect(hoved);
  // Hvid støj, som kort- og skridtlydene klippes ud af
  stoejBuffer = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
  const d = stoejBuffer.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  startMusik();
}

// Første tryk et hvilket som helst sted starter lyden
for (const h of ["pointerdown", "touchstart", "touchend", "click", "keydown"]) {
  window.addEventListener(h, start, { passive: true, capture: true });
}
// Når man kommer tilbage til fanen, skal lyden ofte låses op igen
document.addEventListener("visibilitychange", () => { if (!document.hidden) laasOp(); });

export function erSlukket() { return slukket; }

export function slaaLyd(til) {
  slukket = !til;
  try { localStorage.setItem(SLUKKET_NOEGLE, slukket ? "1" : "0"); } catch (e) { /* */ }
  if (hoved) hoved.gain.setTargetAtTime(slukket ? 0 : 0.9, ctx.currentTime, 0.05);
}

// ---------- Byggeklodser ----------

function stoej(t, varighed, { type = "bandpass", frekvens = 2000, q = 1, styrke = 0.5, fald = varighed } = {}) {
  const k = ctx.createBufferSource();
  k.buffer = stoejBuffer;
  const f = ctx.createBiquadFilter();
  f.type = type;
  f.frequency.value = frekvens;
  f.Q.value = q;
  const g = ctx.createGain();
  g.gain.setValueAtTime(styrke, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + fald);
  k.connect(f).connect(g).connect(hoved);
  k.start(t, Math.random() * 0.5, varighed);
}

function tone(t, frekvens, varighed, { type = "triangle", styrke = 0.3, ud = hoved, glid = null } = {}) {
  const o = ctx.createOscillator();
  o.type = type;
  o.frequency.setValueAtTime(frekvens, t);
  if (glid) o.frequency.exponentialRampToValueAtTime(glid, t + varighed);
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(styrke, t + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, t + varighed);
  o.connect(g).connect(ud);
  o.start(t);
  o.stop(t + varighed + 0.05);
}

const klar = () => ctx && !slukket && ctx.state === "running";

// ---------- Effekter ----------

// Et kort der smides på bordet: et kort "svup" og et lille klask
export function kort(hoejde = 1) {
  if (!klar()) return;
  const t = ctx.currentTime;
  stoej(t, 0.09, { type: "highpass", frekvens: 2500 * hoejde, styrke: 0.35, fald: 0.08 });
  stoej(t + 0.06, 0.05, { frekvens: 1200 * hoejde, q: 2, styrke: 0.4, fald: 0.04 });
}

// Flere kort på én gang (de andre spillere)
export function flereKort(n = 4) {
  if (!klar()) return;
  for (let i = 0; i < n; i++) setTimeout(() => kort(0.8 + Math.random() * 0.4), i * 45);
}

// Stikket samles ind
export function saml() {
  if (!klar()) return;
  const t = ctx.currentTime;
  stoej(t, 0.18, { frekvens: 1800, q: 0.7, styrke: 0.25, fald: 0.18 });
}

// Et skridt på grus
export function skridt() {
  if (!klar()) return;
  const t = ctx.currentTime;
  stoej(t, 0.07, { type: "lowpass", frekvens: 600 + Math.random() * 300, styrke: 0.5, fald: 0.07 });
  stoej(t, 0.05, { frekvens: 3000, q: 1, styrke: 0.06, fald: 0.05 });
}

// Lille klik på knapper
export function klik() {
  if (!klar()) return;
  tone(ctx.currentTime, 900, 0.05, { type: "square", styrke: 0.06 });
}

// Lammeren: et dumpt slag og et "boing"
export function lammer() {
  if (!klar()) return;
  const t = ctx.currentTime;
  stoej(t, 0.2, { type: "lowpass", frekvens: 300, styrke: 1, fald: 0.2 });
  tone(t, 110, 0.25, { type: "sine", styrke: 0.6, glid: 45 });
  tone(t + 0.12, 300, 0.45, { type: "sine", styrke: 0.2, glid: 900 });
}

// Sejr: en glad trompet-agtig fanfare
export function vandt() {
  if (!klar()) return;
  const t = ctx.currentTime;
  [523, 659, 784, 1047].forEach((f, i) => tone(t + i * 0.12, f, i === 3 ? 0.6 : 0.16, { type: "square", styrke: 0.09 }));
}

// Nederlag: "wah wah wah wahhh"
export function tabte() {
  if (!klar()) return;
  const t = ctx.currentTime;
  [[392, 370], [370, 349], [349, 330], [330, 262]].forEach(([a, b], i) =>
    tone(t + i * 0.32, a, i === 3 ? 0.9 : 0.28, { type: "sawtooth", styrke: 0.07, glid: b }));
}

// Vand på saunaovnens sten: et langt "tssssjjj"
export function hvaes() {
  if (!klar()) return;
  const t = ctx.currentTime;
  stoej(t, 1.6, { type: "highpass", frekvens: 3500, styrke: 0.35, fald: 1.6 });
  stoej(t, 0.4, { frekvens: 900, q: 0.8, styrke: 0.25, fald: 0.4 });
}

// En slurk øl: "glug" der går op i tone
export function glug() {
  if (!klar()) return;
  const t = ctx.currentTime;
  const f = 140 + Math.random() * 60;
  tone(t, f, 0.12, { type: "sine", styrke: 0.45, glid: f * 2.2 });
  tone(t + 0.05, f * 1.6, 0.06, { type: "sine", styrke: 0.15, glid: f * 3 });
}

// Et hoved der eksploderer: dumpt brag og knitren af papir
export function bang() {
  if (!klar()) return;
  const t = ctx.currentTime;
  stoej(t, 0.6, { type: "lowpass", frekvens: 500, styrke: 1, fald: 0.6 });
  tone(t, 90, 0.4, { type: "sine", styrke: 0.7, glid: 35 });
  stoej(t + 0.05, 0.3, { type: "highpass", frekvens: 2500, styrke: 0.25, fald: 0.3 });
}

// Et stort "aaaah" af lettelse
export function aah() {
  if (!klar()) return;
  const t = ctx.currentTime;
  tone(t, 330, 0.9, { type: "triangle", styrke: 0.12, glid: 220 });
  tone(t, 262, 0.9, { type: "triangle", styrke: 0.1, glid: 175 });
}

// ---------- Baggrundsmusik ----------
// En lille, rolig vise i loop: bas, akkorder og en simpel melodi.

const BPM = 96;
const SLAG = 60 / BPM;
// Akkorder (grundtoner i Hz) – 4 takter
const AKKORDER = [
  [110, 165, 220, 277],   // A
  [147, 220, 294, 370],   // D
  [123, 185, 247, 311],   // B
  [165, 247, 330, 415],   // E
];
// Melodi pr. takt: [slag, frekvens, længde i slag]
const MELODI = [
  [[0, 440, 1], [1, 554, 0.5], [1.5, 494, 0.5], [2, 440, 1], [3, 370, 1]],
  [[0, 440, 1.5], [1.5, 370, 0.5], [2, 294, 2]],
  [[0, 494, 1], [1, 466, 0.5], [1.5, 415, 0.5], [2, 370, 1], [3, 415, 1]],
  [[0, 330, 1], [1, 415, 1], [2, 494, 2]],
];

let musikTakt = 0;
let naesteTakt = 0;

// Baggrundsmusikken kan slås fra (fx mens en anden spiller guitar)
let musikTil = true;
export function musik(til) {
  musikTil = til;
  if (musikBus) musikBus.gain.setTargetAtTime(til ? 0.16 : 0, ctx.currentTime, 0.2);
}

function startMusik() {
  naesteTakt = ctx.currentTime + 0.2;
  setInterval(planlaeg, 200);
}

function planlaeg() {
  if (!ctx || ctx.state !== "running") return;
  while (naesteTakt < ctx.currentTime + 1) {
    const t0 = naesteTakt;
    const nr = musikTakt % 4;
    const [bas, ...akkord] = AKKORDER[nr];
    // Bas på slag 1 og 3
    tone(t0, bas / 2, SLAG * 1.6, { type: "triangle", styrke: 0.5, ud: musikBus });
    tone(t0 + SLAG * 2, bas / 2 * 1.5, SLAG * 1.6, { type: "triangle", styrke: 0.4, ud: musikBus });
    // "Guitar"-anslag på slag 2 og 4
    for (const s of [1, 3]) akkord.forEach((f, i) => tone(t0 + s * SLAG + i * 0.015, f, SLAG * 0.7, { type: "triangle", styrke: 0.12, ud: musikBus }));
    // Melodien kun hver anden gang rundt, så den ikke bliver for påtrængende
    if (Math.floor(musikTakt / 4) % 2 === 1) {
      for (const [s, f, l] of MELODI[nr]) tone(t0 + s * SLAG, f, l * SLAG * 0.9, { type: "sine", styrke: 0.22, ud: musikBus });
    }
    musikTakt++;
    naesteTakt += SLAG * 4;
  }
}

// ---------- Fjollede stemmer ----------
// Hver figur har sin egen stemmehøjde. Stemmerne er pjattet volapyk
// (hurtige, hoppende "bla-bla"-stavelser) med en prut i ny og næ.

function stavelse(t, f, l, styrke) {
  // Savtak gennem et "mund"-filter, der åbner og lukker = "bla"
  const o = ctx.createOscillator();
  o.type = "sawtooth";
  o.frequency.setValueAtTime(f, t);
  o.frequency.linearRampToValueAtTime(f * (0.85 + Math.random() * 0.35), t + l);
  const mund = ctx.createBiquadFilter();
  mund.type = "bandpass";
  mund.Q.value = 3;
  mund.frequency.setValueAtTime(500, t);
  mund.frequency.linearRampToValueAtTime(1400 + Math.random() * 900, t + l * 0.4);
  mund.frequency.linearRampToValueAtTime(600, t + l);
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(styrke, t + 0.015);
  g.gain.exponentialRampToValueAtTime(0.0001, t + l);
  o.connect(mund).connect(g).connect(hoved);
  o.start(t);
  o.stop(t + l + 0.05);
}

// Pjattet snak. `stemme` = grundtone (fx 180 for dyb, 320 for lys)
export function snak(stemme = 220, antal = 4) {
  if (!klar()) return;
  let t = ctx.currentTime;
  for (let i = 0; i < antal; i++) {
    const l = 0.07 + Math.random() * 0.08;
    stavelse(t, stemme * (0.8 + Math.random() * 0.6), l, 0.18);
    t += l + 0.02;
  }
}

// Fjollet grin: "ha-ha-ha" der falder i tone
export function grin(stemme = 220) {
  if (!klar()) return;
  const t = ctx.currentTime;
  for (let i = 0; i < 5; i++) stavelse(t + i * 0.13, stemme * (1.3 - i * 0.07), 0.1, 0.2);
}

// En prut (dyb, rumlende og lidt boblende)
export function prut() {
  if (!klar()) return;
  const t = ctx.currentTime;
  const l = 0.35 + Math.random() * 0.4;
  const o = ctx.createOscillator();
  o.type = "sawtooth";
  o.frequency.setValueAtTime(90 + Math.random() * 30, t);
  o.frequency.linearRampToValueAtTime(55, t + l);
  // Boblende: lydstyrken vibrerer hurtigt
  const lfo = ctx.createOscillator();
  lfo.frequency.value = 18 + Math.random() * 12;
  const lfoG = ctx.createGain();
  lfoG.gain.value = 0.25;
  const f = ctx.createBiquadFilter();
  f.type = "lowpass";
  f.frequency.value = 420;
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(0.45, t + 0.03);
  g.gain.setValueAtTime(0.4, t + l * 0.7);
  g.gain.exponentialRampToValueAtTime(0.0001, t + l);
  lfo.connect(lfoG).connect(g.gain);
  o.connect(f).connect(g).connect(hoved);
  o.start(t); lfo.start(t);
  o.stop(t + l + 0.05); lfo.stop(t + l + 0.05);
}

// ---------- En hund der gør i baggrunden ----------

function vuf(t, styrke) {
  // Et kort "vuf": tone der hopper op og falder, plus lidt hæs støj
  const o = ctx.createOscillator();
  o.type = "sawtooth";
  o.frequency.setValueAtTime(260, t);
  o.frequency.exponentialRampToValueAtTime(520, t + 0.03);
  o.frequency.exponentialRampToValueAtTime(200, t + 0.14);
  const f = ctx.createBiquadFilter();
  f.type = "bandpass";
  f.frequency.value = 900;
  f.Q.value = 1.2;
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(styrke, t + 0.015);
  g.gain.exponentialRampToValueAtTime(0.0001, t + 0.16);
  // Langt væk: lidt dæmpet
  const fjern = ctx.createBiquadFilter();
  fjern.type = "lowpass";
  fjern.frequency.value = 2200;
  o.connect(f).connect(g).connect(fjern).connect(hoved);
  o.start(t);
  o.stop(t + 0.2);
  stoej(t, 0.12, { frekvens: 1100, q: 1, styrke: styrke * 0.5, fald: 0.12 });
}

export function hund() {
  if (!klar()) return;
  const t = ctx.currentTime;
  const n = 1 + Math.floor(Math.random() * 3);
  for (let i = 0; i < n; i++) vuf(t + i * (0.22 + Math.random() * 0.1), 0.09);
}

// Hunden gør af sig selv med 8-20 sekunders mellemrum
function hundTimer() {
  setTimeout(() => { hund(); hundTimer(); }, 8000 + Math.random() * 12000);
}
hundTimer();

// ---------- Stranden ----------

// En guitarstreng der knipses (simpel "plukket" lyd: kort, lys og falmende)
function streng(t, f, styrke = 0.12, varighed = 0.9) {
  tone(t, f, varighed, { type: "sawtooth", styrke: styrke * 0.5 });
  tone(t, f * 2.01, varighed * 0.5, { type: "triangle", styrke: styrke * 0.4 });
}

// Tomas' guitar: et lidt falsk anslag. `nr` vælger akkorden.
const FALSKE = [
  [82, 123, 165, 208, 247, 330],
  [110, 165, 220, 277, 330],
  [98, 147, 196, 247, 294, 392],
  [73, 110, 147, 220, 294],
];
export function guitar(nr = 0, falsk = 1) {
  if (!klar()) return;
  const t = ctx.currentTime;
  FALSKE[nr % FALSKE.length].forEach((f, i) =>
    streng(t + i * 0.018, f * (1 + (Math.random() - 0.5) * 0.04 * falsk), 0.07, 0.7));
}

// Slangebøssen strammes og slippes: et "svup"
export function svup() {
  if (!klar()) return;
  const t = ctx.currentTime;
  tone(t, 260, 0.14, { type: "triangle", styrke: 0.25, glid: 900 });
  stoej(t, 0.1, { frekvens: 1800, q: 1.5, styrke: 0.2, fald: 0.1 });
}

// Stenen rammer guitaren: hult "klonk" og en streng der springer
export function klonk(springer = true) {
  if (!klar()) return;
  const t = ctx.currentTime;
  tone(t, 180, 0.35, { type: "sine", styrke: 0.6, glid: 120 });
  stoej(t, 0.12, { frekvens: 700, q: 2, styrke: 0.5, fald: 0.12 });
  if (springer) tone(t + 0.03, 660, 0.4, { type: "sawtooth", styrke: 0.08, glid: 1400 });
}

// Stenen rammer manden et andet sted: "bonk"
export function bonk() {
  if (!klar()) return;
  const t = ctx.currentTime;
  tone(t, 300, 0.15, { type: "sine", styrke: 0.45, glid: 140 });
}

// Stenen lander i sandet eller i vandet
export function plask(vand = false) {
  if (!klar()) return;
  const t = ctx.currentTime;
  stoej(t, vand ? 0.5 : 0.12, { type: vand ? "bandpass" : "lowpass", frekvens: vand ? 1500 : 400, q: 0.8, styrke: vand ? 0.35 : 0.3, fald: vand ? 0.5 : 0.12 });
}

// Guitaren går helt i stykker: knas og alle strengene på én gang
export function knas() {
  if (!klar()) return;
  const t = ctx.currentTime;
  stoej(t, 0.5, { type: "lowpass", frekvens: 900, styrke: 0.9, fald: 0.5 });
  stoej(t + 0.04, 0.35, { type: "highpass", frekvens: 2200, styrke: 0.35, fald: 0.35 });
  [82, 110, 147, 196, 247, 330].forEach((f, i) => tone(t + i * 0.01, f, 1.2, { type: "sawtooth", styrke: 0.05, glid: f * 0.7 }));
}

// Gråd: "buhuu-huu" der falder i tone
export function graad(stemme = 170) {
  if (!klar()) return;
  const t = ctx.currentTime;
  [[1.1, 0.45], [1, 0.25], [0.95, 0.25], [0.85, 0.6]].reduce((s, [h, l]) => {
    stavelse(s, stemme * h, l, 0.22);
    return s + l + 0.05;
  }, t);
}

// Ulvefløjt: "fiu-fiuuu"
export function floejt() {
  if (!klar()) return;
  const t = ctx.currentTime;
  tone(t, 900, 0.22, { type: "sine", styrke: 0.25, glid: 2200 });
  tone(t + 0.32, 1000, 0.5, { type: "sine", styrke: 0.25, glid: 600 });
}
