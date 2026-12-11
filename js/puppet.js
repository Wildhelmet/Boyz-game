// Papdukken: en cut-out-figur af separate pap-dele samlet med splitnåle.
// Animationer er nøglestillinger, som afspilles i stopmotion-tempo,
// og hver ramme får et lille tilfældigt ryk ("boil").

import * as lyd from "./lyd.js";
import { tegnLogo, TSHIRT_SORT, TSHIRT_SORT_MOERK } from "./overkrop.js";
import { papStykke, tegnStykke, trapezPunkter, ellipsePunkter, splitnaal, hash, lavLaerred, klippetKant, sti, papirTekstur } from "./paper.js";

const GRAD = Math.PI / 180;

export const STANDARD_FARVER = {
  jakke: "#5f7896",
  jakkeMoerk: "#4b6180",
  hud: "#e0b08a",
  bukser: "#4a4038",
  sko: "#2b231f",
};

// ---------- Nøglestillinger ----------
// Vinkler i grader. Positiv = med uret. Figuren kigger mod højre.
// arm/ben: [skulder/hofte, albue/knæ] for forreste (v) og bageste (h) side.

const STAA = [
  { krop: 0, hoved: 0, y: 0, armV: [6, -10], armH: [-4, -8], benV: [-3, 2], benH: [4, 2] },
  { krop: 1, hoved: -2, y: 0.6, armV: [8, -14], armH: [-2, -12], benV: [-3, 2], benH: [4, 2] },
];

function gaaStilling(hofteV, knaeV, hofteH, knaeH, y) {
  return {
    krop: 3, hoved: -2, y,
    benV: [hofteV, knaeV], benH: [hofteH, knaeH],
    armV: [-hofteV * 0.9, -18], armH: [-hofteH * 0.9, -18],
  };
}
const GAA_HALV = [
  gaaStilling(-26, 4, 24, 12, 0),   // kontakt
  gaaStilling(-12, 12, 16, 42, 2),  // ned
  gaaStilling(2, 6, -6, 58, -1.5),  // passage
];
// Anden halvdel er spejlingen (benene bytter)
const GAA = [
  ...GAA_HALV,
  ...GAA_HALV.map((s) => ({ ...s, benV: s.benH, benH: s.benV, armV: s.armH, armH: s.armV })),
];

const VINK = [
  { krop: -2, hoved: 4, y: 0, armV: [-118, -45], armH: [-4, -8], benV: [-3, 2], benH: [4, 2] },
  { krop: -2, hoved: 2, y: 0, armV: [-128, -10], armH: [-4, -8], benV: [-3, 2], benH: [4, 2] },
];

const JUBEL = [
  { krop: -3, hoved: -6, y: -7, armV: [-128, -35], armH: [-140, -25], benV: [-16, 22], benH: [14, 22] },
  { krop: 0, hoved: 4, y: 0, armV: [-105, -60], armH: [-115, -50], benV: [-4, 4], benH: [6, 4] },
];

export const ANIMATIONER = {
  staa: { stillinger: STAA, hold: 6 },   // hold = antal stopmotion-billeder pr. stilling
  gaa: { stillinger: GAA, hold: 1 },
  vink: { stillinger: VINK, hold: 3 },
  jubel: { stillinger: JUBEL, hold: 3 },
};

// ---------- Standardhoved, hvis man ikke har taget en selfie ----------

export function standardHoved() {
  const B = 200, H = 260;
  const c = lavLaerred(B, H);
  const ctx = c.getContext("2d");
  const ydre = klippetKant(ellipsePunkter(B / 2, H / 2, B / 2 - 4, H / 2 - 4, 40), 2.5, 11);
  sti(ctx, ydre);
  ctx.fillStyle = "#f4ecdc";
  ctx.fill();
  const indre = klippetKant(ellipsePunkter(B / 2, H / 2, B / 2 - 16, H / 2 - 16, 40), 2, 12);
  sti(ctx, indre);
  ctx.fillStyle = "#e3b48c";
  ctx.fill();
  ctx.save();
  ctx.clip();
  papirTekstur(ctx, B, H, 5, 2);
  // Hår
  ctx.fillStyle = "#4a3324";
  sti(ctx, klippetKant([[0, 0], [B, 0], [B, 80], [150, 62], [100, 78], [50, 60], [0, 85]], 3, 4));
  ctx.fill();
  ctx.restore();
  // Ansigt
  ctx.fillStyle = "#2b231f";
  ctx.beginPath(); ctx.ellipse(72, 128, 9, 12, 0, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(128, 128, 9, 12, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = "#2b231f";
  ctx.lineWidth = 6;
  ctx.lineCap = "round";
  ctx.beginPath(); ctx.arc(100, 165, 30, 0.2 * Math.PI, 0.8 * Math.PI); ctx.stroke();
  ctx.fillStyle = "rgba(190,70,50,.35)";
  ctx.beginPath(); ctx.arc(55, 160, 14, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(145, 160, 14, 0, Math.PI * 2); ctx.fill();
  sti(ctx, indre);
  ctx.lineWidth = 2;
  ctx.strokeStyle = "rgba(40,25,15,.5)";
  ctx.stroke();
  return c;
}

// ---------- Dukken ----------

// Alle dukker tegnes 20% mindre end deres "skala" siger (Emils ønske).
export const DUKKE_STOERRELSE = 0.8;

export class Dukke {
  // tshirt: bandnavn på en sort metal-t-shirt (ellers jakke)
  constructor(hoved, { farver = STANDARD_FARVER, seed = 1, tshirt = null } = {}) {
    this.hoved = hoved || standardHoved();
    this.tshirt = tshirt;
    this.farver = tshirt ? { ...STANDARD_FARVER, ...farver, jakke: TSHIRT_SORT, jakkeMoerk: TSHIRT_SORT_MOERK } : farver;
    this.x = 180;
    this.y = 500;
    this.skala = 1;
    this.retning = 1;           // 1 = mod højre, -1 = mod venstre
    this.anim = "staa";
    this.animStart = 0;
    this.maal = null;           // {x, y} som figuren går hen mod
    this.fart = 75;             // enheder pr. sekund
    this.seed = seed;
    this._byg(seed);
  }

  saetHoved(c) { this.hoved = c || standardHoved(); }

  _byg(seed) {
    const f = this.farver;
    const opt = (farve, s, efter) => ({ farve, seed: seed * 31 + s, efter });
    // Krop: pivot ved hoften (0,0), går opad.
    const krop = trapezPunkter(36, 30, 46, 6).map(([x, y]) => [x, y - 46]);
    this.krop = papStykke(krop, opt(f.jakke, 1, this.tshirt ? (ctx) => tegnLogo(ctx, this.tshirt, 1, -30, 30) : (ctx) => {
      // Lynlås og lomme
      ctx.strokeStyle = "rgba(30,30,40,.45)";
      ctx.lineWidth = 1;
      ctx.setLineDash([2, 1.5]);
      ctx.beginPath(); ctx.moveTo(2, -44); ctx.lineTo(1, -2); ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = f.jakkeMoerk;
      ctx.fillRect(5, -20, 9, 8);
      ctx.fillStyle = "rgba(255,255,255,.25)";
      ctx.fillRect(-18, -48, 36, 5); // krave-lys
    }));
    // Hals
    this.hals = papStykke(trapezPunkter(10, 12, 10, 2).map(([x, y]) => [x, y - 6]), opt(f.hud, 2));
    // Overarm: pivot ved skulder, går nedad
    this.overarm = papStykke(trapezPunkter(11, 9, 22, 4).map(([x, y]) => [x, y - 3]), opt(f.jakke, 3));
    this.overarmH = papStykke(trapezPunkter(11, 9, 22, 4).map(([x, y]) => [x, y - 3]), opt(f.jakkeMoerk, 4));
    // Underarm + hånd
    const hand = (farve, s) => papStykke(trapezPunkter(9, 8, 17, 3).map(([x, y]) => [x, y - 2]), opt(farve, s, (ctx) => {
      ctx.fillStyle = f.hud;
      ctx.beginPath(); ctx.ellipse(0, 17, 5.5, 6, 0, 0, Math.PI * 2); ctx.fill();
    }));
    // Med t-shirt er underarmene bare hud
    this.underarm = hand(this.tshirt ? f.hud : f.jakke, 5);
    this.underarmH = hand(this.tshirt ? f.hud : f.jakkeMoerk, 6);
    // Lår og skinneben + sko
    this.laar = papStykke(trapezPunkter(13, 11, 24, 4).map(([x, y]) => [x, y - 3]), opt(f.bukser, 7));
    const skinne = (s) => papStykke(
      [...trapezPunkter(11, 10, 20, 3).map(([x, y]) => [x, y - 2]).slice(0, 4), [6, 18], [15, 19], [15, 24], [-6, 24], [-5.5, 18]],
      opt(f.bukser, s, (ctx) => {
        ctx.fillStyle = f.sko;
        ctx.fillRect(-8, 17, 26, 9);
        ctx.fillStyle = "rgba(255,255,255,.5)";
        ctx.fillRect(-6, 22, 20, 1.2);
      }));
    this.skinne = skinne(8);
    this.skinneH = skinne(9);
  }

  gaaTil(x, y) {
    this.maal = { x, y };
    if (Math.abs(x - this.x) > 2) this.retning = x > this.x ? 1 : -1;
    this.spil("gaa");
  }

  spil(navn) {
    if (this.anim !== navn) {
      this.anim = navn;
      this.animStart = null;
    }
  }

  opdater(dt, spil) {
    if (this.animStart === null) this.animStart = spil.billede;
    if (this.maal) {
      const dx = this.maal.x - this.x, dy = this.maal.y - this.y;
      const d = Math.hypot(dx, dy);
      const trin = this.fart * dt;
      if (d <= trin) {
        this.x = this.maal.x; this.y = this.maal.y;
        this.maal = null;
        this.spil("staa");
      } else {
        this.x += (dx / d) * trin;
        this.y += (dy / d) * trin;
      }
    }
    // Skridt-lyd hver gang en fod rammer jorden
    if (this.anim === "gaa") {
      const a = ANIMATIONER.gaa;
      const i = Math.floor((spil.billede - this.animStart) / a.hold) % a.stillinger.length;
      if (i !== this._sidsteStilling && i % 3 === 0) lyd.skridt();
      this._sidsteStilling = i;
    } else this._sidsteStilling = -1;
  }

  _stilling(spil) {
    const a = ANIMATIONER[this.anim] || ANIMATIONER.staa;
    const start = this.animStart ?? spil.billede;
    const i = Math.floor((spil.billede - start) / a.hold) % a.stillinger.length;
    return a.stillinger[i];
  }

  tegn(ctx, spil) {
    const s = this._stilling(spil);
    const b = spil.billede;
    const id = this.seed * 100;
    // Boil: små tilfældige ryk hvert billede
    const ryk = (n, styrke = 1.3) => hash(b, id + n) * styrke;

    ctx.save();
    ctx.translate(this.x + ryk(1, 0.4), this.y + ryk(2, 0.4));
    ctx.scale(this.skala * DUKKE_STOERRELSE, this.skala * DUKKE_STOERRELSE);

    // Skygge på jorden
    ctx.fillStyle = "rgba(30,20,10,.22)";
    ctx.beginPath();
    ctx.ellipse(0, 0, 24, 5, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.scale(this.retning, 1);
    // Hoften sidder 44 enheder over fødderne
    ctx.translate(0, -44 + s.y);
    spil.skygge(ctx, 1.5 * this.skala, 2 * this.skala);

    const lem = (top, bund, vinkler, led, xOff, nr) => {
      ctx.save();
      ctx.translate(xOff, 0);
      ctx.rotate((vinkler[0] + ryk(nr)) * GRAD);
      tegnStykke(ctx, top);
      ctx.translate(0, led);
      ctx.rotate((vinkler[1] + ryk(nr + 1)) * GRAD);
      tegnStykke(ctx, bund);
      splitnaal(ctx, 0, 0, 1.8);
      ctx.restore();
    };
    this._tegnKrop(ctx, s, ryk, lem);
    ctx.restore();
  }

  _tegnKrop(ctx, s, ryk, lem) {
    const kropV = (s.krop + ryk(3)) * GRAD;
    const skulder = (x) => {
      ctx.rotate(kropV);
      ctx.translate(x, -40);
    };
    // Bageste ben
    lem(this.laar, this.skinneH, s.benH, 21, -3, 20);
    // Bageste arm
    ctx.save();
    skulder(-4);
    lem(this.overarmH, this.underarmH, s.armH, 18, 0, 30);
    ctx.restore();
    // Forreste ben
    lem(this.laar, this.skinne, s.benV, 21, 3, 40);
    // Krop
    ctx.save();
    ctx.rotate(kropV);
    tegnStykke(ctx, this.krop);
    // Hals og hoved
    ctx.translate(0, -44);
    tegnStykke(ctx, this.hals);
    ctx.rotate((s.hoved + ryk(50, 1.8)) * GRAD);
    // Hovedet spejles ikke, så selfien altid vender rigtigt
    ctx.scale(this.retning, 1);
    const hb = 58, hh = hb * (this.hoved.height / this.hoved.width);
    ctx.drawImage(this.hoved, -hb / 2, -hh + 8, hb, hh);
    ctx.restore();
    // Forreste arm
    ctx.save();
    skulder(4);
    lem(this.overarm, this.underarm, s.armV, 18, 0, 60);
    splitnaal(ctx, 0, 0, 2);
    ctx.restore();
  }
}
