// Kapitel: "Strandhygge" – drengene sidder på en strand i Grækenland og nyder
// udsigten til to kvinder. Så kommer Tomas Sebaki med sin akustiske guitar og
// stiller sig i vejen. Træk i slangebøssen og ram guitaren 5 gange, så den går
// i stykker, og Tomas går grædende hjem.
//
// Banen er lodret: drengene sidder nederst, kvinderne øverst, og Tomas
// vralter frem og tilbage foran kvinderne.

import { OpgaveScene } from "../opgave.js";
import { Overkrop } from "../overkrop.js";
import * as lyd from "../lyd.js";
import { papStykke, tegnStykke, trapezPunkter, ellipsePunkter, splitnaal, hash, lavLaerred, klippetKant, sti, papirTekstur, rng } from "../paper.js";

// ---------- Indstillinger (ret her for at gøre det lettere/sværere) ----------
const TRAEF_FOR_AT_VINDE = 5;  // Så mange gange skal guitaren rammes
const ANTAL_STEN = 15;         // Så mange sten har man
const TOMAS_FART = 45;         // Hvor hurtigt Tomas går frem og tilbage
const FART_PR_TRAEF = 10;      // Han bliver lidt hurtigere for hvert træf
const BUE = 85;                // Hvor højt stenen flyver (højere = sværere at ramme kort)

const GRAD = Math.PI / 180;
const SORT = "#2b231f";

// ---------- Hjælpere ----------

// Tegn et "papir"-stykke direkte (klippet kant, tekstur og skygge)
function klip(ctx, punkter, farve, seed, { ru = 1.4, tekstur = 1, skygge = null, B = 400, H = 800 } = {}) {
  const kp = klippetKant(punkter, ru, seed);
  if (skygge) skygge(true);
  sti(ctx, kp);
  ctx.fillStyle = farve;
  ctx.fill();
  if (skygge) skygge(false);
  if (tekstur) {
    ctx.save();
    sti(ctx, kp);
    ctx.clip();
    papirTekstur(ctx, B, H, seed + 3, tekstur);
    ctx.restore();
  }
  return kp;
}

function hjerte(ctx, x, y, r, farve) {
  ctx.fillStyle = farve;
  ctx.beginPath();
  ctx.moveTo(x, y + r * 0.9);
  ctx.bezierCurveTo(x - r * 1.4, y, x - r * 0.9, y - r * 1.1, x, y - r * 0.35);
  ctx.bezierCurveTo(x + r * 0.9, y - r * 1.1, x + r * 1.4, y, x, y + r * 0.9);
  ctx.fill();
}

function node(ctx, x, y, s, farve = SORT) {
  ctx.fillStyle = farve;
  ctx.strokeStyle = farve;
  ctx.lineWidth = 1.6 * s;
  ctx.beginPath(); ctx.ellipse(x, y, 4 * s, 3 * s, -0.4, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.moveTo(x + 3.5 * s, y - 1 * s); ctx.lineTo(x + 3.5 * s, y - 15 * s); ctx.lineTo(x + 9 * s, y - 10 * s); ctx.stroke();
}

// ---------- Kulissen: græsk strand af pap ----------

class Strand {
  constructor() { this.lag = null; this._noegle = ""; }

  tegn(ctx, spil, lay) {
    const noegle = `${spil.B}x${spil.H}x${spil.dpr}`;
    if (noegle !== this._noegle) {
      this._noegle = noegle;
      this.lag = this._byg(spil, lay);
    }
    ctx.drawImage(this.lag, 0, 0, spil.B, spil.H);
  }

  _byg(spil, lay) {
    const { B, H } = spil;
    const res = spil.skala * spil.dpr;
    const c = lavLaerred(B * res, H * res);
    const ctx = c.getContext("2d");
    ctx.scale(res, res);
    const skygge = (on) => {
      ctx.shadowColor = on ? "rgba(30,25,10,.3)" : "transparent";
      ctx.shadowOffsetX = on ? 2 * res : 0;
      ctx.shadowOffsetY = on ? 3 * res : 0;
      ctx.shadowBlur = 0;
    };
    const k = (p, farve, seed, o = {}) => klip(ctx, p, farve, seed, { skygge, B, H, ...o });

    // Himmel
    ctx.fillStyle = "#9fd3ee";
    ctx.fillRect(0, 0, B, lay.horisont + 4);
    papirTekstur(ctx, B, lay.horisont, 201, 1.2);
    // Sol med stråler
    const sx = B * 0.82, sy = lay.horisont * 0.38;
    const straaler = [];
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * Math.PI * 2;
      const r = i % 2 ? 22 : 32;
      straaler.push([sx + Math.cos(a) * r, sy + Math.sin(a) * r]);
    }
    k(straaler, "#f6c64a", 202, { ru: 1 });
    k(ellipsePunkter(sx, sy, 19, 19, 22), "#f9dd72", 203, { ru: 0.8 });
    // Skyer
    const sky = (x, y, s, seed) => {
      const p = [];
      for (let i = 0; i < 16; i++) {
        const a = (i / 16) * Math.PI * 2;
        const rr = 1 + (i % 2 ? 0.15 : -0.05);
        p.push([x + Math.cos(a) * 30 * s * rr, y + Math.sin(a) * 11 * s * rr - Math.max(0, Math.sin(-a)) * 6 * s]);
      }
      k(p, "#fbf7ef", seed, { ru: 1, tekstur: 0.6 });
    };
    sky(B * 0.2, lay.horisont * 0.3, 1, 204);
    sky(B * 0.5, lay.horisont * 0.55, 0.7, 205);

    // Klippe med hvide huse og blå kupler (til venstre)
    const kl = lay.horisont;
    k([[-10, kl + 4], [-10, kl - 46], [B * 0.08, kl - 58], [B * 0.2, kl - 52], [B * 0.3, kl - 30], [B * 0.38, kl - 8], [B * 0.42, kl + 4]], "#c9a274", 206, { ru: 2 });
    const hus = (x, y, b, h, seed, kuppel) => {
      k([[x, y], [x + b, y], [x + b, y - h], [x, y - h]], "#f8f5ee", seed, { ru: 0.6, tekstur: 0.5 });
      ctx.fillStyle = "#2d6fb7";
      ctx.fillRect(x + b * 0.35, y - h * 0.55, b * 0.3, h * 0.3);
      if (kuppel) k(ellipsePunkter(x + b / 2, y - h, b * 0.38, b * 0.34, 14).filter(([, py]) => py <= y - h + 1), "#2d6fb7", seed + 1, { ru: 0.5, tekstur: 0.4 });
    };
    hus(B * 0.03, kl - 40, 16, 12, 210, false);
    hus(B * 0.09, kl - 44, 20, 14, 212, true);
    hus(B * 0.16, kl - 38, 14, 10, 214, false);
    hus(B * 0.22, kl - 28, 18, 12, 216, false);
    hus(B * 0.28, kl - 16, 14, 10, 218, true);

    // Havet i striber
    const hav = ["#2f86bd", "#3a97cb", "#4aa8d6", "#63bade"];
    const hb = (lay.vandkant - lay.horisont) / hav.length;
    hav.forEach((f, i) => {
      const y = lay.horisont + i * hb;
      const p = [[-10, y + 6]];
      for (let x = -10; x <= B + 10; x += 16) p.push([x, y + ((x / 16) % 2 ? -1.5 : 1.5)]);
      p.push([B + 10, y + hb + 6], [-10, y + hb + 6]);
      k(p, f, 220 + i, { ru: 0.8, tekstur: 0.7 });
    });
    // Lille sejlbåd
    const bx = B * 0.62, by = lay.horisont + hb * 0.9;
    k([[bx - 16, by], [bx + 16, by], [bx + 11, by + 6], [bx - 11, by + 6]], "#b8442f", 230, { ru: 0.4, tekstur: 0.3 });
    k([[bx, by - 2], [bx, by - 26], [bx + 13, by - 4]], "#fbf7ef", 231, { ru: 0.4, tekstur: 0.3 });

    // Skum ved vandkanten
    const skum = [[-10, lay.vandkant - 2]];
    for (let x = -10; x <= B + 10; x += 9) skum.push([x, lay.vandkant + ((x / 9) % 2 ? -4 : 2)]);
    skum.push([B + 10, lay.vandkant + 8], [-10, lay.vandkant + 8]);
    k(skum, "#f3f8f8", 232, { ru: 0.8, tekstur: 0.4 });

    // Sandet
    k([[-10, lay.vandkant + 5], [B + 10, lay.vandkant + 3], [B + 10, H + 10], [-10, H + 10]], "#edd39c", 233, { ru: 1.5, tekstur: 1.4 });
    // Vådt sand lige ved vandet
    ctx.fillStyle = "rgba(170,140,90,.25)";
    ctx.fillRect(0, lay.vandkant + 5, B, 8);
    // Småsten, muslinger og fodspor
    const r = rng(240);
    for (let i = 0; i < 40; i++) {
      const x = r() * B, y = lay.vandkant + 16 + r() * (H - lay.vandkant - 16);
      const d = 0.5 + (y - lay.horisont) / (H - lay.horisont);
      ctx.fillStyle = ["rgba(150,120,80,.45)", "rgba(250,240,220,.8)", "rgba(120,110,100,.4)"][i % 3];
      ctx.beginPath(); ctx.ellipse(x, y, 2.2 * d, 1.4 * d, r() * 3, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = "rgba(160,120,70,.25)";
    for (let i = 0; i < 9; i++) {
      const x = B * 0.06 + i * 7 + (i % 2) * 6, y = H * 0.68 - i * 18;
      ctx.beginPath(); ctx.ellipse(x, y, 3, 5, 0.2, 0, Math.PI * 2); ctx.fill();
    }

    // Kvindernes håndklæder
    const haandklaede = (x, y, farve1, farve2, seed) => {
      const kp = k([[x - 30, y - 6], [x + 34, y - 8], [x + 40, y + 10], [x - 36, y + 12]], farve1, seed, { ru: 0.8, tekstur: 0.6 });
      ctx.save();
      sti(ctx, kp);
      ctx.clip();
      ctx.fillStyle = farve2;
      for (let i = -40; i < 44; i += 12) ctx.fillRect(x + i, y - 10, 5, 24);
      ctx.restore();
    };
    haandklaede(lay.damer[0].x, lay.damer[0].y, "#f2f0ea", "#2d6fb7", 250);
    haandklaede(lay.damer[1].x, lay.damer[1].y, "#e9b949", "#e07b2e", 252);

    // Store håndklæder under drengene (langs bunden)
    const ty = lay.drengeY - 6;
    const farver = [["#b8442f", "#f2f0ea"], ["#2d6fb7", "#f2f0ea"], ["#5d7a4a", "#e9b949"], ["#7a5a8c", "#f2f0ea"], ["#e07b2e", "#f2f0ea"]];
    lay.drenge.forEach((p, i) => {
      const [f1, f2] = farver[i % farver.length];
      const x = p.x;
      const bund = ty + lay.haandklaede;
      const kp = k([[x - 32, ty], [x + 32, ty - 2], [x + 37, bund], [x - 37, bund + 2]], f1, 260 + i, { ru: 1, tekstur: 0.6 });
      ctx.save();
      sti(ctx, kp);
      ctx.clip();
      ctx.fillStyle = f2;
      for (let y = ty + 12; y < bund; y += 22) ctx.fillRect(x - 50, y, 100, 7);
      ctx.restore();
    });
    return c;
  }
}

// ---------- De to kvinder ----------

function kvindeHoved(type) {
  const B = 120, H = 150;
  const c = lavLaerred(B, H);
  const ctx = c.getContext("2d");
  const hud = type === "blaa" ? "#efc29c" : "#d9a077";
  const haar = type === "blaa" ? "#ecc65a" : "#3a2418";
  // Hvid papirkant
  ctx.fillStyle = "#f4ecdc";
  if (type === "blaa") {
    sti(ctx, klippetKant([[14, 50], [60, 8], [106, 50], [112, 146], [8, 146]], 2, 301)); ctx.fill();
    // Langt lyst hår bag hovedet
    sti(ctx, klippetKant([[20, 52], [60, 14], [100, 52], [106, 142], [14, 142]], 2, 302));
    ctx.fillStyle = haar; ctx.fill();
  } else {
    sti(ctx, klippetKant(ellipsePunkter(60, 40, 58, 22, 30), 2, 303)); ctx.fill();
  }
  ctx.fillStyle = "#f4ecdc";
  sti(ctx, klippetKant(ellipsePunkter(60, 82, 40, 48, 30), 2, 304)); ctx.fill();
  const ansigt = klippetKant(ellipsePunkter(60, 84, 35, 43, 30), 1.6, 305);
  sti(ctx, ansigt);
  ctx.fillStyle = hud; ctx.fill();
  ctx.save();
  ctx.clip();
  papirTekstur(ctx, B, H, 306, 1.2);
  // Pandehår
  ctx.fillStyle = haar;
  sti(ctx, klippetKant([[0, 0], [B, 0], [B, 62], [88, 52], [64, 62], [40, 50], [18, 62], [0, 62]], 1.6, 307));
  ctx.fill();
  ctx.restore();
  // Øjne med vipper, røde læber, kinder
  ctx.fillStyle = SORT;
  ctx.strokeStyle = SORT;
  ctx.lineWidth = 2.5;
  ctx.lineCap = "round";
  for (const x of [46, 74]) {
    ctx.beginPath(); ctx.ellipse(x, 84, 4, 5, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.moveTo(x - 6, 78); ctx.lineTo(x - 9, 75); ctx.stroke();
  }
  ctx.fillStyle = "rgba(220,90,90,.35)";
  for (const x of [38, 82]) { ctx.beginPath(); ctx.arc(x, 100, 7, 0, Math.PI * 2); ctx.fill(); }
  ctx.fillStyle = "#c7362a";
  ctx.beginPath(); ctx.ellipse(60, 108, 10, 4.5, 0, 0, Math.PI); ctx.fill();
  ctx.beginPath(); ctx.ellipse(60, 108, 9, 2.5, 0, Math.PI, Math.PI * 2); ctx.fill();
  sti(ctx, ansigt);
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = "rgba(40,25,15,.45)";
  ctx.stroke();
  if (type === "stribet") {
    // Stor stråhat med rødt bånd
    ctx.fillStyle = "#e7cf8f";
    sti(ctx, klippetKant(ellipsePunkter(60, 44, 56, 13, 30), 1.2, 308)); ctx.fill();
    sti(ctx, klippetKant([[34, 46], [38, 16], [60, 10], [82, 16], [86, 46]], 1.2, 309)); ctx.fill();
    ctx.fillStyle = "#b8442f";
    ctx.fillRect(36, 34, 48, 7);
    ctx.strokeStyle = "rgba(120,90,40,.5)";
    ctx.lineWidth = 1;
    sti(ctx, klippetKant(ellipsePunkter(60, 44, 56, 13, 30), 1.2, 308)); ctx.stroke();
  } else {
    // Solbriller skubbet op i håret
    ctx.fillStyle = SORT;
    for (const x of [44, 76]) { ctx.beginPath(); ctx.ellipse(x, 40, 11, 8, 0, 0, Math.PI * 2); ctx.fill(); }
    ctx.fillRect(52, 37, 16, 3);
  }
  return c;
}

class Kvinde {
  constructor(type, seed) {
    this.type = type;
    this.seed = seed;
    this.x = 0;
    this.y = 0;
    this.skala = 0.8;
    this.side = type === "blaa" ? -1 : 1; // hvilken side benene peger til
    this.vinker = false;
    this.afsloeret = -1;   // easter egg: billede hvor badedragten faldt af
    const hud = type === "blaa" ? "#efc29c" : "#d9a077";
    const dragt = (ctx) => {
      if (type === "stribet") {
        ctx.fillStyle = "#f4f1ea";
        for (let y = -46; y < 4; y += 9) ctx.fillRect(-30, y, 60, 4.5);
      }
    };
    const dragtFarve = type === "blaa" ? "#2f6fd0" : "#24427a";
    this.hoved = kvindeHoved(type);
    this.bar = papStykke([[-13, -46], [-8, -42], [0, -40], [8, -42], [13, -46], [15, -20], [17, 0], [-17, 0], [-15, -20]], { farve: hud, seed: seed + 2 });
    this.dragtFarve = dragtFarve;
    this.skuldre = papStykke(trapezPunkter(30, 26, 14, 5).map(([x, y]) => [x, y - 52]), { farve: hud, seed: seed + 1 });
    this.krop = papStykke([[-13, -46], [-8, -42], [0, -40], [8, -42], [13, -46], [15, -20], [17, 0], [-17, 0], [-15, -20]], { farve: dragtFarve, seed: seed + 2, efter: dragt });
    this.hals = papStykke(trapezPunkter(8, 9, 10, 2).map(([x, y]) => [x, y - 60]), { farve: hud, seed: seed + 3 });
    this.laar = papStykke(trapezPunkter(15, 12, 36, 5).map(([x, y]) => [x, y - 4]), { farve: hud, seed: seed + 4 });
    this.skinneben = papStykke(trapezPunkter(11, 9, 32, 4).map(([x, y]) => [x, y - 3]), { farve: hud, seed: seed + 5 });
    this.arm = papStykke(trapezPunkter(8, 7, 24, 3).map(([x, y]) => [x, y - 2]), { farve: hud, seed: seed + 6 });
    this.underarm = papStykke(trapezPunkter(7, 6, 22, 3).map(([x, y]) => [x, y - 2]), {
      farve: hud, seed: seed + 7,
      efter: (ctx) => { ctx.fillStyle = hud; ctx.beginPath(); ctx.ellipse(0, 21, 4.5, 5, 0, 0, Math.PI * 2); ctx.fill(); },
    });
  }

  tegn(ctx, spil) {
    const b = spil.billede;
    const ryk = (n, st = 1.5) => hash(b, this.seed * 50 + n) * st;
    const s = this.side;
    ctx.save();
    ctx.translate(this.x + ryk(1, 0.3), this.y);
    ctx.scale(this.skala, this.skala);
    spil.skygge(ctx, 1.2 * this.skala, 1.6 * this.skala);
    // Benene ligger til siden: låret skråt op til knæet, skinnebenet ned
    const ben = (dx, n) => {
      ctx.save();
      ctx.translate(dx, -6);
      ctx.rotate((-s * 70 + ryk(n, 2)) * GRAD);
      tegnStykke(ctx, this.laar);
      ctx.translate(0, 34);
      ctx.rotate((s * 110 + ryk(n + 1, 2)) * GRAD);
      tegnStykke(ctx, this.skinneben);
      ctx.restore();
    };
    ben(-s * 4, 10);
    ben(s * 4, 12);
    // Den ene arm støtter bag hende
    const arm = (x, sk, al, n) => {
      ctx.save();
      ctx.translate(x, -50);
      ctx.rotate((sk + ryk(n, 2)) * GRAD);
      tegnStykke(ctx, this.arm);
      ctx.translate(0, 23);
      ctx.rotate((al + ryk(n + 1, 3)) * GRAD);
      tegnStykke(ctx, this.underarm);
      ctx.restore();
    };
    arm(-s * 13, s * 28, 0, 20);
    tegnStykke(ctx, this.skuldre);
    if (this.afsloeret >= 0) {
      tegnStykke(ctx, this.bar);
      // Badedragten glider ned om hofterne, og en censur-bjælke dækker
      const fald = Math.min(1, (b - this.afsloeret) / 4);
      ctx.save();
      ctx.shadowColor = "transparent";
      ctx.fillStyle = this.dragtFarve;
      sti(ctx, klippetKant([[-16, -14 + fald * 8], [16, -14 + fald * 8], [18, 1], [-18, 1]], 0.8, this.seed + 9));
      ctx.fill();
      ctx.translate(0, -32);
      ctx.rotate((-6 + ryk(40, 3)) * GRAD);
      ctx.fillStyle = SORT;
      sti(ctx, klippetKant([[-33, -10.5], [33, -10.5], [33, 10.5], [-33, 10.5]], 0.8, this.seed + 10));
      ctx.fill();
      ctx.fillStyle = "#f4ecdc";
      ctx.font = "16px Haand, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("BEEEP", 0, 1);
      ctx.restore();
    } else {
      tegnStykke(ctx, this.krop);
    }
    tegnStykke(ctx, this.hals);
    ctx.save();
    ctx.translate(0, -60);
    ctx.rotate(ryk(5, 2) * GRAD);
    const hb = 40, hh = hb * (this.hoved.height / this.hoved.width);
    ctx.drawImage(this.hoved, -hb / 2, -hh + 8, hb, hh);
    ctx.restore();
    // Den anden arm: hviler på knæet, eller vinker til drengene
    if (this.vinker) {
      const f = Math.floor(b / 3) % 2;
      arm(s * 13, -s * 150, f ? -s * 25 : s * 25, 30);
    } else {
      arm(s * 13, -s * 40, s * 30, 30);
    }
    ctx.restore();
  }
}

// Parasol mellem kvinderne
function lavParasol() {
  const p = [];
  for (let i = 0; i <= 12; i++) {
    const a = Math.PI + (i / 12) * Math.PI;
    p.push([Math.cos(a) * 52, Math.sin(a) * 22]);
  }
  for (let i = 6; i >= 0; i--) p.push([-52 + (i / 6) * 104, 4 + (i % 2 ? 4 : 0)]);
  return {
    skaerm: papStykke(p, {
      farve: "#f4f1ea", seed: 320,
      efter: (ctx) => {
        ctx.fillStyle = "#2d6fb7";
        for (let i = 0; i < 6; i += 2) {
          const a1 = -52 + i * (104 / 6), a2 = a1 + 104 / 6;
          ctx.beginPath(); ctx.moveTo(0, -24); ctx.lineTo(a1, 10); ctx.lineTo(a2, 10); ctx.closePath(); ctx.fill();
        }
      },
    }),
    stang: papStykke([[-2, 0], [2, 0], [2, 92], [-2, 92]], { farve: "#8a5a34", seed: 321 }),
  };
}

// ---------- Tomas Sebaki ----------

function tomasHoved(udtryk) {
  const B = 150, H = 190;
  const c = lavLaerred(B, H);
  const ctx = c.getContext("2d");
  const hud = "#f0a989";
  // Hvid papirkant
  ctx.fillStyle = "#f4ecdc";
  sti(ctx, klippetKant(ellipsePunkter(B / 2, 104, 68, 76, 40), 2.5, 401)); ctx.fill();
  sti(ctx, klippetKant(ellipsePunkter(B / 2, 162, 50, 24, 24), 2, 402)); ctx.fill();
  for (const x of [10, 140]) { sti(ctx, klippetKant(ellipsePunkter(x, 108, 14, 18, 14), 1.5, 403 + x)); ctx.fill(); }
  // Ører
  for (const x of [14, 136]) {
    sti(ctx, klippetKant(ellipsePunkter(x, 108, 10, 14, 14), 1.2, 405 + x));
    ctx.fillStyle = "#e3957a"; ctx.fill();
  }
  // Dobbelthage
  sti(ctx, klippetKant(ellipsePunkter(B / 2, 160, 44, 19, 24), 1.5, 407));
  ctx.fillStyle = hud; ctx.fill();
  // Ansigtet
  const ansigt = klippetKant(ellipsePunkter(B / 2, 104, 62, 70, 40), 2, 408);
  sti(ctx, ansigt);
  ctx.fillStyle = hud; ctx.fill();
  ctx.save();
  ctx.clip();
  papirTekstur(ctx, B, H, 409, 1.5);
  // Fedtet hår i siderne (skaldet på toppen)
  ctx.fillStyle = "#4a3422";
  sti(ctx, klippetKant([[0, 60], [26, 58], [30, 100], [14, 118], [0, 120]], 1.5, 410)); ctx.fill();
  sti(ctx, klippetKant([[B, 60], [B - 26, 58], [B - 30, 100], [B - 14, 118], [B, 120]], 1.5, 411)); ctx.fill();
  // Skinnende isse
  ctx.fillStyle = "rgba(255,255,255,.35)";
  ctx.beginPath(); ctx.ellipse(56, 52, 18, 8, -0.4, 0, Math.PI * 2); ctx.fill();
  // Skægstubbe
  ctx.fillStyle = "rgba(60,40,30,.45)";
  const r = rng(412);
  for (let i = 0; i < 90; i++) {
    const a = r() * Math.PI, rr = 30 + r() * 34;
    const x = B / 2 + Math.cos(a) * rr * 0.95, y = 120 + Math.sin(a) * rr * 0.75;
    ctx.fillRect(x, y, 1.6, 1.6);
  }
  ctx.restore();
  // Overkæmning: tynde hårstrå hen over issen
  ctx.strokeStyle = "#4a3422";
  ctx.lineWidth = 2;
  for (let i = 0; i < 4; i++) {
    ctx.beginPath();
    ctx.moveTo(26, 66 + i * 4);
    ctx.quadraticCurveTo(70, 34 + i * 5, 122, 60 + i * 4);
    ctx.stroke();
  }
  // Solbriller skubbet op på panden
  ctx.fillStyle = "#1c1a1a";
  for (const x of [54, 96]) { ctx.beginPath(); ctx.ellipse(x, 52, 15, 9, 0, 0, Math.PI * 2); ctx.fill(); }
  ctx.fillRect(66, 49, 18, 3);
  // Øjenbryn (ét stort, buskede)
  ctx.strokeStyle = "#3a2618";
  ctx.lineWidth = 7;
  ctx.lineCap = "round";
  const bryn = udtryk === "graad" ? [86, 76] : udtryk === "sur" ? [74, 86] : [78, 80];
  ctx.beginPath();
  ctx.moveTo(38, bryn[0]); ctx.lineTo(70, bryn[1]); ctx.lineTo(80, bryn[1]); ctx.lineTo(112, bryn[0]);
  ctx.stroke();
  // Øjne
  ctx.fillStyle = SORT;
  ctx.strokeStyle = SORT;
  if (udtryk === "graad") {
    ctx.lineWidth = 4;
    for (const x of [56, 94]) { ctx.beginPath(); ctx.arc(x, 98, 8, Math.PI * 1.15, Math.PI * 1.85); ctx.stroke(); }
  } else if (udtryk === "synger") {
    ctx.lineWidth = 4;
    for (const x of [56, 94]) { ctx.beginPath(); ctx.arc(x, 92, 8, Math.PI * 0.15, Math.PI * 0.85); ctx.stroke(); }
  } else {
    for (const x of [56, 94]) { ctx.beginPath(); ctx.arc(x, 96, 4.5, 0, Math.PI * 2); ctx.fill(); }
  }
  // Poser under øjnene
  ctx.strokeStyle = "rgba(150,70,60,.45)";
  ctx.lineWidth = 2;
  for (const x of [56, 94]) { ctx.beginPath(); ctx.arc(x, 102, 9, Math.PI * 0.2, Math.PI * 0.8); ctx.stroke(); }
  // Stor rød næse
  ctx.fillStyle = "#e27a66";
  sti(ctx, klippetKant(ellipsePunkter(B / 2, 118, 14, 12, 16), 1, 413)); ctx.fill();
  ctx.fillStyle = "rgba(255,255,255,.4)";
  ctx.beginPath(); ctx.arc(70, 114, 3.5, 0, Math.PI * 2); ctx.fill();
  // Tynd overskæg
  ctx.strokeStyle = "#3a2618";
  ctx.lineWidth = 3.5;
  ctx.beginPath(); ctx.moveTo(52, 136); ctx.quadraticCurveTo(75, 128, 98, 136); ctx.stroke();
  // Munden
  ctx.fillStyle = "#7a2622";
  if (udtryk === "synger") {
    ctx.beginPath(); ctx.ellipse(B / 2, 148, 12, 10, 0, 0, Math.PI * 2); ctx.fill();
  } else if (udtryk === "graad") {
    ctx.beginPath();
    ctx.moveTo(56, 154); ctx.quadraticCurveTo(66, 140, 75, 148); ctx.quadraticCurveTo(84, 140, 94, 154);
    ctx.quadraticCurveTo(75, 162, 56, 154); ctx.fill();
    // Tårer
    ctx.fillStyle = "#7fb2d6";
    for (const x of [50, 100]) {
      ctx.beginPath(); ctx.moveTo(x, 104); ctx.quadraticCurveTo(x - 7, 130, x, 140); ctx.quadraticCurveTo(x + 7, 130, x, 104); ctx.fill();
    }
  } else if (udtryk === "sur") {
    ctx.lineWidth = 4.5;
    ctx.strokeStyle = "#7a2622";
    ctx.beginPath(); ctx.arc(B / 2, 160, 14, Math.PI * 1.2, Math.PI * 1.8); ctx.stroke();
  } else {
    // Selvglad grin, lidt skævt
    ctx.lineWidth = 4.5;
    ctx.strokeStyle = "#7a2622";
    ctx.beginPath(); ctx.arc(B / 2 + 4, 138, 16, Math.PI * 0.15, Math.PI * 0.8); ctx.stroke();
  }
  sti(ctx, ansigt);
  ctx.lineWidth = 2;
  ctx.strokeStyle = "rgba(40,25,15,.5)";
  ctx.stroke();
  return c;
}

// Guitaren set fra siden, liggende langs x-aksen. Kroppen til højre, halsen til venstre.
const GUITAR_KROP = (() => {
  const p = [];
  // Underbuen (stor) og overbuen (lille), med en talje imellem
  for (let i = 0; i <= 20; i++) {
    const a = -Math.PI / 2 + (i / 20) * Math.PI;
    p.push([18 + Math.cos(a) * 26, Math.sin(a) * 28]);
  }
  p.push([-2, 19]);
  for (let i = 0; i <= 16; i++) {
    const a = Math.PI / 2 + (i / 16) * Math.PI;
    p.push([-16 + Math.cos(a) * 20, Math.sin(a) * 22]);
  }
  p.push([-2, -19]);
  return p;
})();

function lavGuitar() {
  return {
    krop: papStykke(GUITAR_KROP, {
      farve: "#d99a52", seed: 430,
      efter: (ctx) => {
        // Mørk kant, lydhul og stol
        ctx.strokeStyle = "#7a4a28";
        ctx.lineWidth = 3;
        sti(ctx, GUITAR_KROP);
        ctx.stroke();
        ctx.fillStyle = "#2b1a10";
        ctx.beginPath(); ctx.arc(-4, 0, 9, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = "#a86a32";
        ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.arc(-4, 0, 12, 0, Math.PI * 2); ctx.stroke();
        ctx.fillStyle = "#4a2e18";
        ctx.fillRect(24, -9, 5, 18);
        // Et klistermærke
        ctx.fillStyle = "#e9b949";
        ctx.beginPath(); ctx.arc(30, 14, 5, 0, Math.PI * 2); ctx.fill();
      },
    }),
    hals: papStykke([[-30, -5], [-100, -5], [-100, 5], [-30, 5]], {
      farve: "#7a4a28", seed: 431,
      efter: (ctx) => {
        ctx.strokeStyle = "#c9b48a";
        ctx.lineWidth = 0.8;
        for (let x = -36; x > -100; x -= 8 - (x + 36) * -0.02) { ctx.beginPath(); ctx.moveTo(x, -5); ctx.lineTo(x, 5); ctx.stroke(); }
      },
    }),
    hoved: papStykke([[-99, -6], [-118, -8], [-120, 8], [-99, 6]], {
      farve: "#5a3620", seed: 432,
      efter: (ctx) => {
        ctx.fillStyle = "#d8d2c4";
        for (const x of [-104, -110, -116]) { ctx.beginPath(); ctx.arc(x, -10, 2, 0, Math.PI * 2); ctx.fill(); ctx.beginPath(); ctx.arc(x, 10, 2, 0, Math.PI * 2); ctx.fill(); }
      },
    }),
  };
}

class Tomas {
  constructor() {
    this.x = 0;
    this.y = 0;
    this.skala = 0.95;
    this.maal = null;
    this.fart = TOMAS_FART;
    this.pause = 0;
    this.spiller = false;
    this.skade = 0;          // 0-5: hvor smadret guitaren er
    this.harGuitar = true;
    this.udtryk = "glad";
    this.ramt = 0;           // billeder tilbage af "av!"-ryk
    this.graeder = false;
    this.anslag = 0;
    const hud = "#f0a989";
    const o = (farve, seed, efter) => ({ farve, seed, efter });
    this.hoveder = { glad: tomasHoved("glad"), synger: tomasHoved("synger"), sur: tomasHoved("sur"), graad: tomasHoved("graad") };
    this.guitar = lavGuitar();
    // Tykke, behårede ben i hvide tennissokker og sandaler
    this.ben = papStykke(trapezPunkter(22, 17, 50, 6).map(([x, y]) => [x, y - 2]), o(hud, 440, (ctx) => {
      ctx.strokeStyle = "rgba(60,35,20,.5)";
      ctx.lineWidth = 0.8;
      const r = rng(441);
      for (let i = 0; i < 14; i++) { const x = -8 + r() * 16, y = 4 + r() * 26; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 1.5, y - 3); ctx.stroke(); }
      ctx.fillStyle = "#f4f1ea";
      ctx.fillRect(-12, 34, 24, 10);
      ctx.fillStyle = "rgba(120,120,140,.5)";
      ctx.fillRect(-12, 35, 24, 2);
      ctx.fillStyle = "#6b4426";
      ctx.fillRect(-12, 44, 24, 6);
    }));
    this.shorts = papStykke(trapezPunkter(74, 84, 28, 6).map(([x, y]) => [x, y - 66]), o("#e07a2e", 442, (ctx) => {
      // Blomster
      const r = rng(443);
      for (let i = 0; i < 9; i++) {
        const x = -38 + r() * 76, y = -64 + r() * 24;
        ctx.fillStyle = ["#f4e04d", "#c7362a", "#f4f1ea"][i % 3];
        for (let k = 0; k < 5; k++) { const a = (k / 5) * Math.PI * 2; ctx.beginPath(); ctx.arc(x + Math.cos(a) * 3, y + Math.sin(a) * 3, 2.2, 0, Math.PI * 2); ctx.fill(); }
      }
      ctx.fillStyle = "rgba(60,30,10,.4)";
      ctx.fillRect(-2, -54, 3, 16);
    }));
    this.skuldre = papStykke(ellipsePunkter(0, -142, 42, 15, 22), o(hud, 444, (ctx) => {
      ctx.strokeStyle = "rgba(60,35,20,.55)";
      ctx.lineWidth = 0.9;
      const r = rng(445);
      for (let i = 0; i < 26; i++) { const x = -38 + r() * 76, y = -152 + r() * 14; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 1.5, y - 3); ctx.stroke(); }
    }));
    // Stor mave i en plettet, hvid undertrøje
    this.mave = papStykke(ellipsePunkter(0, -98, 47, 48, 30), o("#ece6d6", 446, (ctx) => {
      ctx.fillStyle = "rgba(200,160,60,.35)";
      ctx.beginPath(); ctx.ellipse(-14, -82, 9, 6, 0.4, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(18, -110, 6, 4, -0.2, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "rgba(160,60,40,.3)";
      ctx.beginPath(); ctx.ellipse(10, -70, 5, 4, 0, 0, Math.PI * 2); ctx.fill();
      // Ærmegab med hud og bryst-hår i halsudskæringen
      ctx.fillStyle = hud;
      ctx.beginPath(); ctx.ellipse(0, -146, 16, 12, 0, 0, Math.PI * 2); ctx.fill();
      for (const s of [-1, 1]) { ctx.beginPath(); ctx.ellipse(s * 44, -128, 10, 16, 0, 0, Math.PI * 2); ctx.fill(); }
      ctx.strokeStyle = "rgba(60,35,20,.6)";
      ctx.lineWidth = 0.9;
      for (let i = 0; i < 8; i++) { const x = -8 + i * 2.2, y = -140 + (i % 3) * 2; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 1, y - 3); ctx.stroke(); }
    }));
    this.hals = papStykke(trapezPunkter(30, 34, 14, 4).map(([x, y]) => [x, y - 160]), o(hud, 447));
    // Hestehale: lang, fedtet og hænger ned over skulderen
    this.hestehale = papStykke([[-5, 0], [5, 0], [8, 18], [7, 40], [2, 56], [-3, 40], [-6, 18]], o("#4a3422", 448, (ctx) => {
      ctx.fillStyle = "#b8442f";
      ctx.fillRect(-5, 3, 10, 4);
      ctx.strokeStyle = "rgba(255,255,255,.25)";
      ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(-1, 10); ctx.lineTo(1, 48); ctx.stroke();
    }));
    this.overarm = papStykke(trapezPunkter(17, 15, 32, 6).map(([x, y]) => [x, y - 3]), o(hud, 449));
    this.underarm = papStykke(trapezPunkter(15, 12, 30, 5).map(([x, y]) => [x, y - 3]), o(hud, 450, (ctx) => {
      ctx.fillStyle = hud;
      ctx.beginPath(); ctx.ellipse(0, 28, 8, 8.5, 0, 0, Math.PI * 2); ctx.fill();
    }));
  }

  // Guitarens midte (i verden) og hvor meget den fylder – til at ramme den
  guitarInfo() {
    const s = this.skala;
    return { x: this.x + 8 * s, y: this.y - 90 * s, rx: 42 * s, ry: 34 * s };
  }

  gaaTil(x) { this.maal = x; }

  opdater(dt, spil) {
    if (this.ramt > 0) this.ramt--;
    if (this.ramt > 0 && !this.graeder) return;
    if (this.maal !== null) {
      const d = this.maal - this.x;
      const trin = this.fart * dt;
      if (Math.abs(d) <= trin) {
        this.x = this.maal;
        this.maal = null;
      } else {
        this.x += Math.sign(d) * trin;
        if (spil.billede % 4 === 0) lyd.skridt();
      }
    }
  }

  tegn(ctx, spil) {
    const b = spil.billede;
    const ryk = (n, st = 1.3) => hash(b, 900 + n) * st;
    const gaar = this.maal !== null && (this.ramt === 0 || this.graeder);
    const trin = Math.floor(b / 2) % 2;
    let benV = 0, benH = 0, vip = 0, bob = 0;
    if (gaar) {
      // Vralter fra side til side
      benV = trin ? 10 : -4;
      benH = trin ? 4 : -10;
      vip = trin ? 4 : -4;
      bob = trin ? -3 : 0;
    }
    if (this.ramt > 0 && !this.graeder) {
      vip = (this.ramt % 2 ? 1 : -1) * 7;
      bob = -6;
    }
    ctx.save();
    ctx.translate(this.x + ryk(1, 0.5), this.y);
    ctx.scale(this.skala, this.skala);
    ctx.fillStyle = "rgba(40,25,10,.25)";
    ctx.beginPath(); ctx.ellipse(0, 0, 46, 9, 0, 0, Math.PI * 2); ctx.fill();
    ctx.translate(0, bob);
    ctx.rotate(vip * GRAD);
    spil.skygge(ctx, 1.5 * this.skala, 2 * this.skala);

    const ben = (v, x, n) => {
      ctx.save();
      ctx.translate(x, -50);
      ctx.rotate((v + ryk(n, 1.5)) * GRAD);
      tegnStykke(ctx, this.ben);
      splitnaal(ctx, 0, 2, 2.5);
      ctx.restore();
    };
    const arm = (x, sk, al, n) => {
      ctx.save();
      ctx.translate(x, -140);
      ctx.rotate((sk + ryk(n, 2)) * GRAD);
      tegnStykke(ctx, this.overarm);
      ctx.translate(0, 30);
      ctx.rotate((al + ryk(n + 1, 2.5)) * GRAD);
      tegnStykke(ctx, this.underarm);
      splitnaal(ctx, 0, 0, 2.5);
      ctx.restore();
    };

    ben(benH, -18, 10);
    ben(benV, 18, 12);
    tegnStykke(ctx, this.shorts);
    tegnStykke(ctx, this.skuldre);
    tegnStykke(ctx, this.mave);
    tegnStykke(ctx, this.hals);
    // Hestehalen hænger bag ved hans venstre skulder og svinger lidt
    ctx.save();
    ctx.translate(-30, -186);
    ctx.rotate((14 + (gaar ? (trin ? 8 : -6) : 0) + ryk(20, 3)) * GRAD);
    tegnStykke(ctx, this.hestehale);
    ctx.restore();
    // Hovedet
    let hoved = this.hoveder.glad;
    if (this.graeder) hoved = this.hoveder.graad;
    else if (this.ramt > 0 || this.udtryk === "sur") hoved = this.hoveder.sur;
    else if (this.spiller) hoved = Math.floor(b / 3) % 2 ? this.hoveder.synger : this.hoveder.glad;
    ctx.save();
    ctx.translate(0, -158);
    ctx.rotate((ryk(30, 2.5) + (this.graeder ? (b % 2 ? 6 : -6) : 0)) * GRAD);
    const hb = 66, hh = hb * (hoved.height / hoved.width);
    ctx.drawImage(hoved, -hb / 2, -hh + 12, hb, hh);
    ctx.restore();

    if (this.graeder) {
      // Hænderne op til ansigtet
      arm(-40, -150, -30, 40);
      arm(40, 150, 30, 42);
    } else if (this.harGuitar) {
      // Venstre arm (set fra os) holder om halsen
      arm(-40, 16, 99, 40);
      this._tegnGuitar(ctx, spil);
      // Højre arm slår på strengene
      const slag = this.spiller && this.ramt === 0 ? (Math.floor(b / 2) % 2 ? 50 : 78) : 64;
      arm(40, -19, slag, 42);
    } else {
      arm(-40, 12, -20, 40);
      arm(40, -12, 20, 42);
    }
    ctx.restore();
  }

  _tegnGuitar(ctx, spil) {
    const G = this.guitar;
    const sk = this.skade;
    ctx.save();
    ctx.translate(4, -92);
    ctx.rotate((22 + hash(spil.billede, 77) * 1.5) * GRAD);
    // Halsen: knækket og hængende ved skade 4
    ctx.save();
    if (sk >= 4) {
      ctx.translate(-56, 0);
      ctx.rotate(-38 * GRAD);
      ctx.translate(56, 0);
    }
    tegnStykke(ctx, G.hals);
    tegnStykke(ctx, G.hoved);
    ctx.restore();
    tegnStykke(ctx, G.krop);
    ctx.shadowColor = "transparent";
    // Strenge
    ctx.strokeStyle = "rgba(235,230,215,.9)";
    ctx.lineWidth = 0.7;
    for (let i = 0; i < 6; i++) {
      const y = -3.5 + i * 1.4;
      const knaekket = (sk >= 2 && (i === 1 || i === 4)) || (sk >= 3 && i === 2) || (sk >= 4 && i > 2);
      ctx.beginPath();
      if (knaekket) {
        // En sprunget streng krøller ud fra stolen
        ctx.moveTo(26, y);
        ctx.quadraticCurveTo(36 + i * 2, y + 14, 30 + i * 3, y + 22 + (i % 2) * 6);
      } else if (sk >= 4) {
        ctx.moveTo(26, y); ctx.lineTo(-56, y);
      } else {
        ctx.moveTo(26, y); ctx.lineTo(-104, y);
      }
      ctx.stroke();
    }
    // Revner og huller
    ctx.strokeStyle = SORT;
    ctx.lineWidth = 1.4;
    if (sk >= 1) {
      ctx.beginPath(); ctx.moveTo(4, 4); ctx.lineTo(10, 10); ctx.lineTo(8, 15); ctx.lineTo(15, 22); ctx.stroke();
    }
    if (sk >= 2) {
      ctx.beginPath(); ctx.moveTo(-10, -8); ctx.lineTo(-14, -14); ctx.lineTo(-11, -18); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(20, -10); ctx.lineTo(28, -16); ctx.lineTo(32, -24); ctx.stroke();
    }
    if (sk >= 3) {
      ctx.fillStyle = "#2b1a10";
      sti(ctx, klippetKant([[14, -4], [22, -12], [30, -6], [34, 4], [26, 12], [18, 8]], 1.6, 460));
      ctx.fill();
      ctx.fillStyle = "#f0dcb2";
      sti(ctx, [[22, -12], [26, -18], [28, -10]]); ctx.fill();
    }
    if (sk >= 4) {
      ctx.beginPath(); ctx.moveTo(-28, 16); ctx.lineTo(-20, 8); ctx.lineTo(-24, 0); ctx.stroke();
    }
    ctx.restore();
  }
}

// ---------- Slangebøssen ----------

function lavSlangeboesse() {
  const trae = "#8a5a34";
  return {
    gaffel: papStykke([[-4, 0], [4, 0], [5, 36], [24, 4], [30, 8], [8, 46], [7, 80], [-7, 80], [-8, 46], [-30, 8], [-24, 4], [-5, 36]], {
      farve: trae, seed: 470,
      efter: (ctx) => {
        ctx.fillStyle = "#b8442f";
        ctx.fillRect(-8, 56, 16, 5);
        ctx.fillRect(-8, 66, 16, 5);
      },
    }),
  };
}

// ---------- Scenen ----------

class StrandScene extends OpgaveScene {
  constructor(spil) {
    super();
    this.strand = new Strand();
    this.mig = spil.karakter;
    const alle = spil.karakterer && spil.karakterer.length ? spil.karakterer : [this.mig];
    // Spilleren sidder i midten bag slangebøssen
    const andre = alle.filter((k) => k.id !== this.mig.id);
    this.drenge = [...andre.slice(0, 2), this.mig, ...andre.slice(2)].map((k, i) => {
      const o = new Overkrop(k, { seed: i + 11, bar: true });
      o.tilfaeldig = true;
      return o;
    });
    this.kvinder = [new Kvinde("blaa", 510), new Kvinde("stribet", 530)];
    this.parasol = lavParasol();
    this.tomas = new Tomas();
    if (new URLSearchParams(location.search).has("test")) window.__scene = this; // til automatiske tests
    this.boesse = lavSlangeboesse();
    this.fase = "hygge";
    this.faseStart = 0;
    this.sten = ANTAL_STEN;
    this.traef = 0;
    this.skud = [];         // sten i luften
    this.spor = [];         // sidste skuds bane (svage prikker)
    this.sigte = null;      // { sx, sy, tx, ty } mens man trækker
    this.splinter = [];
    this.plask = [];
    this.hjerter = [];
    this.noder = [];
    this.bobler = [];
    this.vandt = false;
    this.skudt = 0;
  }

  tilpas(spil) {
    const { B, H } = spil;
    const horisont = H * 0.17;
    const slY = H * 0.875;
    this.lay = {
      horisont,
      vandkant: H * 0.24,
      damer: [{ x: B * 0.31, y: H * 0.335 }, { x: B * 0.69, y: H * 0.335 }],
      parasol: { x: B * 0.5, y: H * 0.335 },
      tomasY: H * 0.52,
      tomasMin: B * 0.22,
      tomasMax: B * 0.78,
      drengeY: H * 0.78,
      haandklaede: H * 0.1,
      drenge: [0.1, 0.3, 0.5, 0.7, 0.9].map((f, i) => ({ x: B * f, y: H * 0.78 + (i === 2 ? 0 : -4) })),
      boesse: { x: B / 2, y: slY },
      traek: Math.min(80, H - slY - 10),
      bunke: { x: B * 0.73, y: H * 0.93 },
    };
    const l = this.lay;
    l.dMand = slY - l.tomasY;
    l.dMax = slY - horisont - 6;
    this.kvinder.forEach((k, i) => { k.x = l.damer[i].x; k.y = l.damer[i].y; });
    this.drenge.forEach((o, i) => {
      const p = l.drenge[i] || l.drenge[0];
      o.x = p.x; o.y = p.y; o.skala = 0.88;
    });
    this.tomas.y = l.tomasY;
    if (this.fase === "hygge") this.tomas.x = B + 90;
    this.strand._noegle = "";
  }

  start(spil) { this._spil = spil; }

  forlad() { lyd.musik(true); }

  begynd(spil) {
    super.begynd(spil);
    this.visHud(spil, "Sikke en udsigt...");
    this._fase("hygge", spil);
  }

  _fase(f, spil) {
    this.fase = f;
    this.faseStart = spil.billede;
  }

  _snak(tekst, hvem, dy, tid = 22) {
    this.bobler = this.bobler.filter((b) => b.hvem !== hvem);
    this.bobler.push({ tekst, hvem, dy, tid });
  }

  _hud(spil) {
    this.visHud(spil, `Guitar: ${this.traef} / ${TRAEF_FOR_AT_VINDE} · Sten: ${this.sten}`);
  }

  // ----- Slangebøssen: tryk, træk og slip -----

  tryk(x, y, spil = this._spil) {
    if (!this.aktiv || this.fase !== "skyd" || this.sten <= 0 || this.skud.length) return;
    if (y < spil.H * 0.55) return;
    this.sigte = { sx: x, sy: y, tx: 0, ty: 0 };
  }

  flyt(x, y) {
    if (!this.sigte) return;
    let tx = x - this.sigte.sx, ty = y - this.sigte.sy;
    const l = Math.hypot(tx, ty), m = this.lay.traek;
    if (l > m) { tx *= m / l; ty *= m / l; }
    this.sigte.tx = tx;
    this.sigte.ty = ty;
  }

  slip(x, y, spil = this._spil) {
    if (!this.sigte) return;
    this.flyt(x, y);
    const { tx, ty } = this.sigte;
    this.sigte = null;
    const l = Math.hypot(tx, ty);
    if (l < 12 || ty < 4 || this.fase !== "skyd") return; // for lidt træk eller forkert retning
    this._skyd(tx, ty, spil);
  }

  // Banen for et skud: retning og kraft ud fra hvor langt man har trukket
  _bane(tx, ty) {
    const l = Math.hypot(tx, ty);
    const kraft = Math.min(1, l / this.lay.traek);
    const D = Math.max(20, kraft * this.lay.dMax);
    return {
      dx: -tx / l, dy: -ty / l, D,
      top: BUE * D / this.lay.dMand,
      T: 0.55 + 0.45 * kraft,
    };
  }

  _punkt(bane, u) {
    const b = this.lay.boesse;
    return {
      gx: b.x + bane.dx * bane.D * u,
      gy: b.y + bane.dy * bane.D * u,
      z: 4 * bane.top * u * (1 - u),
    };
  }

  _skyd(tx, ty, spil) {
    const bane = this._bane(tx, ty);
    this.sten--;
    this.skudt++;
    lyd.svup();
    const p = this._punkt(bane, 0);
    this.skud.push({ bane, u: 0, ...p });
    this.spor = [];
    this._hud(spil);
    const mig = this.drenge[2];
    mig.tilfaeldig = false;
    mig.saetFagt("peg", spil);
  }

  // Afstand-skala: ting længere væk (højere oppe) er mindre
  _perspektiv(gy) {
    const l = this.lay;
    return 0.45 + 0.55 * Math.max(0, Math.min(1.1, (gy - l.horisont) / (l.boesse.y - l.horisont)));
  }

  _opdaterSkud(dt, spil) {
    const T = this.tomas;
    for (const s of this.skud) {
      const forrige = s.gy;
      s.u = Math.min(1, s.u + dt / s.bane.T);
      Object.assign(s, this._punkt(s.bane, s.u));
      this.spor.push({ x: s.gx, y: s.gy - s.z });
      // Passerer stenen Tomas?
      if (this.fase === "skyd" && forrige > T.y && s.gy <= T.y) {
        const f = (forrige - T.y) / (forrige - s.gy);
        const uK = s.u - (dt / s.bane.T) * (1 - f);
        const k = this._punkt(s.bane, uK);
        if (this._ramTomas(k, spil)) { s.vaek = true; continue; }
      }
      // Skjult: rammer man kvinden i blåt, falder badedragten af
      const K = this.kvinder[0];
      if (this.fase === "skyd" && K.afsloeret < 0 && forrige > K.y && s.gy <= K.y) {
        const f = (forrige - K.y) / (forrige - s.gy);
        const k = this._punkt(s.bane, s.u - (dt / s.bane.T) * (1 - f));
        if (Math.abs(k.gx - K.x) < 24 && k.z > 0 && k.z < 70) {
          s.vaek = true;
          K.afsloeret = spil.billede;
          lyd.bonk();
          setTimeout(() => lyd.floejt(), 250);
          this.plask.push({ x: k.gx, y: k.gy - k.z, t: 0, stjerne: true, s: 0.7 });
          this._snak("Hov! Min badedragt!", K, 95, 26);
          this.drenge.forEach((o) => { o.hoved = o.karakter.hoveder.vinder; this._hjerte(o); });
          setTimeout(() => this.drenge.forEach((o) => { if (this.fase === "skyd") o.hoved = o.karakter.hoveder.taber; }), 3000);
          continue;
        }
      }
      if (s.u >= 1) {
        s.vaek = true;
        const vand = s.gy < this.lay.vandkant;
        lyd.plask(vand);
        this.plask.push({ x: s.gx, y: s.gy, t: 0, vand, s: this._perspektiv(s.gy) });
      }
    }
    this.skud = this.skud.filter((s) => !s.vaek);
  }

  _ramTomas(k, spil) {
    const T = this.tomas;
    const sk = T.skala;
    const lx = (k.gx - T.x) / sk, lz = k.z / sk;
    const sx = k.gx, sy = k.gy - k.z;
    // Guitaren
    if (T.harGuitar && ((lx - 8) / 42) ** 2 + ((lz - 90) / 34) ** 2 <= 1) {
      this.traef++;
      T.skade = this.traef;
      T.ramt = 8;
      lyd.klonk(this.traef >= 2);
      this._splinter(sx, sy, 5, ["#d99a52", "#7a4a28", "#f0dcb2"]);
      this.plask.push({ x: sx, y: sy, t: 0, stjerne: true, s: 1 });
      const replikker = ["Av! Min guitar!", "Hey! Stop det!", "Hvem kaster med sten?!", "Nej nej nej!", "MIN GUITAR!"];
      this._snak(replikker[Math.min(replikker.length - 1, this.traef - 1)], T, 215, 18);
      T.fart = TOMAS_FART + FART_PR_TRAEF * this.traef;
      if (this.traef >= TRAEF_FOR_AT_VINDE) this._smadret(spil);
      else this._hud(spil);
      return true;
    }
    // Hovedet eller kroppen: det gør ondt, men tæller ikke
    const hoved = (lx / 30) ** 2 + ((lz - 178) / 34) ** 2 <= 1;
    const krop = Math.abs(lx) < 46 && lz > 0 && lz < 150;
    if (hoved || krop) {
      lyd.bonk();
      T.ramt = 6;
      this.plask.push({ x: sx, y: sy, t: 0, stjerne: true, s: 0.8 });
      this._snak(hoved ? "AV! Mit hoved!" : "Av!", T, 215, 14);
      return true;
    }
    return false;
  }

  _splinter(x, y, n, farver) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, r = 3 + Math.random() * 6;
      this.splinter.push({
        x, y, vx: (Math.random() - 0.5) * 220, vy: -80 - Math.random() * 160,
        rot: Math.random() * 6, vr: (Math.random() - 0.5) * 14, t: 0,
        poly: [[Math.cos(a) * r, Math.sin(a) * r], [Math.cos(a + 2.3) * r * 0.6, Math.sin(a + 2.3) * r * 0.6], [Math.cos(a + 4) * r * 0.8, Math.sin(a + 4) * r * 0.8]],
        farve: farver[i % farver.length], gulv: y + 40 + Math.random() * 30,
      });
    }
  }

  _smadret(spil) {
    const T = this.tomas;
    const g = T.guitarInfo();
    T.harGuitar = false;
    T.spiller = false;
    lyd.knas();
    this._splinter(g.x, g.y, 16, ["#d99a52", "#7a4a28", "#2b1a10", "#f0dcb2", "#5a3620"]);
    this.visHud(spil, "Guitaren er smadret!");
    this._fase("smadret", spil);
    this.sigte = null;
  }

  _glade(spil) {
    this.drenge.forEach((o) => {
      o.tilfaeldig = false;
      o.hoved = o.karakter.hoveder.vinder;
      o.saetFagt("jubel", spil);
    });
  }

  opdater(dt, spil) {
    const b = spil.billede;
    const t = b - this.faseStart;
    const l = this.lay;
    const T = this.tomas;
    for (const o of this.drenge) o.opdater(spil);
    T.opdater(dt, spil);
    for (const bo of this.bobler) bo.tid--;
    this.bobler = this.bobler.filter((bo) => bo.tid > 0);

    if (this.fase === "hygge") {
      // Drengene nyder udsigten: små hjerter stiger op
      if (b % 6 === 0) this._hjerte(this.drenge[b % 5]);
      if (t === 34) {
        this._fase("tomasInd", spil);
        T.x = spil.B + 90;
        T.fart = 70;
        T.gaaTil(spil.B * 0.5);
        this.visHud(spil, "Hvem er det der?");
      }
    } else if (this.fase === "tomasInd") {
      if (t === 8) {
        // Drengene genkender ham og råber i kor
        this._snak("ÅRH, DET' TOMAS SEBAKI,\nDEN LORT!", { x: spil.B / 2, y: l.drengeY }, 128, 34);
        this.drenge.forEach((o, i) => {
          o.tilfaeldig = false;
          o.hoved = o.karakter.hoveder.taber;
          o.saetFagt(["hovedet", "skuldre", "fejl", "skuldre", "hovedet"][i], spil);
          setTimeout(() => lyd.snak((o.karakter.stemme || 220) * 0.85, 7), i * 25);
        });
      }
      if (T.maal === null && !this._ankommet) {
        this._ankommet = b;
        this._snak("Hej drenge! Skal I høre en sang?", T, 215, 26);
      }
      if (this._ankommet && b - this._ankommet === 24) {
        this._fase("skyd", spil);
        T.spiller = true;
        T.fart = TOMAS_FART;
        lyd.musik(false);
        this._hud(spil);
      }
    } else if (this.fase === "skyd") {
      // Tomas vralter frem og tilbage og spiller
      if (T.maal === null) {
        if (T.pause > 0) T.pause--;
        else {
          let m;
          do { m = l.tomasMin + Math.random() * (l.tomasMax - l.tomasMin); } while (Math.abs(m - T.x) < 50);
          T.gaaTil(m);
          T.pause = Math.floor(Math.random() * Math.max(2, 14 - this.traef * 3));
        }
      }
      if (T.ramt === 0 && t % 6 === 0) {
        lyd.guitar(T.anslag++, 1 + this.traef);
        const g = T.guitarInfo();
        this.noder.push({ x: g.x + 10, y: g.y - 20, vx: 10 + Math.random() * 20, t: 0, skaev: this.traef });
      }
      if (t % 70 === 40 && T.ramt === 0) {
        const sange = ["♪ Lalala, Grækenland! ♪", "♪ Åh baby baby ♪", "♪ Solen og jeg ♪", "♪ Hør min smukke sang ♪"];
        this._snak(sange[Math.floor(t / 70) % sange.length], T, 215, 18);
      }
      // Drengene surmuler
      if (t % 30 === 0) this.drenge.forEach((o, i) => { if (!(i === 2 && o.fagt === "peg" && this.skud.length)) o.saetFagt(["hovedet", "skuldre", "fejl", "bank"][(i + t / 30) % 4], spil); });
      if (this.sten <= 0 && !this.skud.length) {
        this._fase("tabt", spil);
        this.visHud(spil, "Ikke flere sten...");
        this._snak("En sang til? Ja tak!", T, 215, 30);
      }
    } else if (this.fase === "smadret") {
      if (t === 4) { T.graeder = true; lyd.graad(); this._snak("Buhuuu! Min guitar!", T, 215, 24); }
      if (t === 8) this._glade(spil);
      if (t === 18) {
        T.fart = 120;
        T.gaaTil(T.x < spil.B / 2 ? -100 : spil.B + 100);
        lyd.musik(true);
      }
      if (t === 30) lyd.graad(150);
      if (t === 22) this.visHud(spil, "Udsigten er tilbage!");
      if (t === 30) { this.kvinder.forEach((k) => (k.vinker = true)); lyd.vandt(); }
      if (t > 22 && b % 4 === 0) this._hjerte(this.drenge[b % 5]);
      if (t === 66) { this.vandt = true; this.klaret(); }
    } else if (this.fase === "tabt") {
      if (t % 6 === 0) { lyd.guitar(T.anslag++, 1 + this.traef); }
      if (t === 6) lyd.tabte();
      if (t === 40) { this.vandt = false; this.klaret(); }
    }

    this._opdaterSkud(dt, spil);

    for (const p of this.splinter) {
      if (p.y < p.gulv) {
        p.vy += 600 * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.rot += p.vr * dt;
      }
      p.t++;
    }
    this.splinter = this.splinter.filter((p) => p.t < 80);
    for (const p of this.plask) p.t++;
    this.plask = this.plask.filter((p) => p.t < 10);
    for (const h of this.hjerter) { h.y -= 40 * dt; h.x += Math.sin(h.t * 0.7) * 0.6; h.t++; }
    this.hjerter = this.hjerter.filter((h) => h.t < 22);
    for (const n of this.noder) { n.y -= 30 * dt; n.x += n.vx * dt; n.t++; }
    this.noder = this.noder.filter((n) => n.t < 18);
  }

  _hjerte(o) {
    const h = o.hovedInfo();
    this.hjerter.push({ x: h.x + (Math.random() - 0.5) * 20, y: h.y - h.h * 0.5, t: 0 });
  }

  // ----- Tegning -----

  tegn(ctx, spil) {
    const l = this.lay;
    const T = this.tomas;
    this.strand.tegn(ctx, spil, l);
    // Parasol og kvinder
    ctx.save();
    spil.skygge(ctx, 1.5, 2);
    tegnStykke(ctx, this.parasol.stang, l.parasol.x, l.parasol.y - 92 * 0.7);
    ctx.save();
    ctx.translate(l.parasol.x, l.parasol.y - 92 * 0.7);
    ctx.rotate(hash(spil.billede >> 2, 3) * 0.02);
    tegnStykke(ctx, this.parasol.skaerm);
    ctx.restore();
    ctx.restore();
    for (const k of this.kvinder) k.tegn(ctx, spil);

    // Ting bag Tomas
    for (const p of this.plask) if (p.y < T.y) this._tegnPlask(ctx, p);
    for (const s of this.skud) if (s.gy < T.y) this._tegnSten(ctx, s);
    if (T.x > -80 && T.x < spil.B + 80) T.tegn(ctx, spil);
    for (const n of this.noder) {
      ctx.save();
      ctx.globalAlpha = 1 - n.t / 18;
      ctx.translate(n.x, n.y);
      ctx.rotate(n.skaev ? hash(n.t, 3) * 0.5 * n.skaev : 0.1);
      node(ctx, 0, 0, 1.1);
      ctx.restore();
    }
    for (const p of this.splinter) {
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.fillStyle = p.farve;
      sti(ctx, p.poly);
      ctx.fill();
      ctx.restore();
    }

    // Drengene på deres håndklæder
    for (const o of this.drenge) o.tegn(ctx, spil);
    this._tegnBadebukser(ctx, spil);
    for (const h of this.hjerter) {
      ctx.save();
      ctx.globalAlpha = Math.min(1, (22 - h.t) / 6);
      spil.skygge(ctx, 1, 1.5);
      hjerte(ctx, h.x, h.y, 6, "#d9435a");
      ctx.restore();
    }

    this._tegnBunke(ctx, spil);
    this._tegnBoesse(ctx, spil);
    for (const p of this.plask) if (p.y >= T.y) this._tegnPlask(ctx, p);
    for (const s of this.skud) if (s.gy >= T.y) this._tegnSten(ctx, s);
    for (const bo of this.bobler) this._tegnBoble(ctx, spil, bo);
  }

  _tegnBadebukser(ctx, spil) {
    const farver = ["#2d6fb7", "#b8442f", "#e9b949", "#5d7a4a", "#7a5a8c"];
    this.drenge.forEach((o, i) => {
      const s = o.skala;
      ctx.save();
      ctx.translate(o.x, o.y);
      ctx.scale(s, s);
      spil.skygge(ctx, 1, 1.5);
      ctx.fillStyle = farver[i % farver.length];
      sti(ctx, klippetKant([[-23, -3], [23, -3], [30, 18], [-30, 18]], 1, 600 + i));
      ctx.fill();
      ctx.shadowColor = "transparent";
      ctx.fillStyle = "rgba(255,255,255,.6)";
      ctx.fillRect(-23, -1, 46, 2.5);
      ctx.restore();
    });
  }

  _tegnBunke(ctx, spil) {
    const p = this.lay.bunke;
    const r = rng(700);
    ctx.save();
    spil.skygge(ctx, 1, 1.5);
    for (let i = 0; i < this.sten; i++) {
      const x = p.x + (i % 5) * 9 - 18 + r() * 3, y = p.y - Math.floor(i / 5) * 6 + r() * 2;
      ctx.fillStyle = ["#8e8681", "#7d7672", "#a19a94"][i % 3];
      ctx.beginPath(); ctx.ellipse(x, y, 5.5, 4.5, r(), 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  }

  _tegnBoesse(ctx, spil) {
    const b = this.lay.boesse;
    const venstre = [b.x - 27, b.y - 6], hoejre = [b.x + 27, b.y - 6];
    const pose = this.sigte ? [b.x + this.sigte.tx, b.y + this.sigte.ty] : [b.x, b.y];
    // Sigte-prikker: hele stenens bane. Der hvor prikkerne passerer Tomas,
    // er der hvor stenen rammer ham (efter ham bliver prikkerne svage).
    if (this.sigte && Math.hypot(this.sigte.tx, this.sigte.ty) >= 12 && this.sigte.ty > 4) {
      const bane = this._bane(this.sigte.tx, this.sigte.ty);
      for (let u = 0.05; u <= 1.001; u += 0.05) {
        const p = this._punkt(bane, u);
        const s = this._perspektiv(p.gy);
        ctx.fillStyle = p.gy < this.tomas.y ? "rgba(255,255,255,.35)" : "rgba(255,255,255,.95)";
        ctx.beginPath(); ctx.arc(p.gx, p.gy - p.z, 3.2 * s, 0, Math.PI * 2); ctx.fill();
      }
    } else if (this.spor.length && this.fase === "skyd") {
      // Det sidste skuds bane, svagt
      ctx.fillStyle = "rgba(255,255,255,.35)";
      for (const p of this.spor) { ctx.beginPath(); ctx.arc(p.x, p.y, 2, 0, Math.PI * 2); ctx.fill(); }
    }
    ctx.save();
    spil.skygge(ctx, 2, 3);
    // Bageste elastik
    ctx.strokeStyle = "#5a2a1c";
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(...venstre); ctx.lineTo(...pose); ctx.stroke();
    tegnStykke(ctx, this.boesse.gaffel, b.x, b.y - 10);
    ctx.shadowColor = "transparent";
    // Sten i læderlappen
    if (this.fase === "skyd" && this.sten > 0 && !this.skud.length) {
      ctx.fillStyle = "#6b4426";
      ctx.beginPath(); ctx.ellipse(pose[0], pose[1], 11, 7, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#8e8681";
      ctx.beginPath(); ctx.ellipse(pose[0], pose[1] - 2, 7, 6, 0, 0, Math.PI * 2); ctx.fill();
    }
    ctx.strokeStyle = "#5a2a1c";
    ctx.beginPath(); ctx.moveTo(...hoejre); ctx.lineTo(...pose); ctx.stroke();
    ctx.restore();
    // Hjælpetekst indtil første skud
    if (this.fase === "skyd" && this.skudt === 0 && !this.sigte && Math.floor(spil.billede / 5) % 2 === 0) {
      ctx.save();
      ctx.translate(b.x - 82, b.y + 22);
      ctx.rotate(-0.12);
      ctx.font = "24px Haand, sans-serif";
      ctx.textAlign = "center";
      ctx.lineWidth = 5;
      ctx.strokeStyle = "#f4ecdc";
      ctx.strokeText("Træk ned", 0, 0);
      ctx.strokeText("og slip!", 0, 24);
      ctx.fillStyle = "#b8442f";
      ctx.fillText("Træk ned", 0, 0);
      ctx.fillText("og slip!", 0, 24);
      ctx.restore();
      // Pil nedad
      ctx.strokeStyle = "#b8442f";
      ctx.lineWidth = 4;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(b.x + 44, b.y - 4); ctx.lineTo(b.x + 44, b.y + 34);
      ctx.moveTo(b.x + 36, b.y + 24); ctx.lineTo(b.x + 44, b.y + 34); ctx.lineTo(b.x + 52, b.y + 24);
      ctx.stroke();
    }
  }

  _tegnSten(ctx, s) {
    const p = this._perspektiv(s.gy);
    // Skygge på sandet
    ctx.fillStyle = "rgba(40,25,10,.25)";
    ctx.beginPath(); ctx.ellipse(s.gx, s.gy, 6 * p, 2.5 * p, 0, 0, Math.PI * 2); ctx.fill();
    ctx.save();
    ctx.translate(s.gx, s.gy - s.z);
    const k = p * (1 + s.z / 400);
    ctx.fillStyle = "#8e8681";
    ctx.beginPath(); ctx.ellipse(0, 0, 7 * k, 6 * k, s.u * 8, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "rgba(40,25,15,.6)";
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.fillStyle = "rgba(255,255,255,.4)";
    ctx.beginPath(); ctx.arc(-2 * k, -2 * k, 2 * k, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }

  _tegnPlask(ctx, p) {
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.scale(p.s, p.s);
    if (p.stjerne) {
      // Lille "pang"-stjerne ved et træf
      const r = 16 + p.t * 2;
      const pt = [];
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2;
        pt.push([Math.cos(a) * r * (i % 2 ? 0.5 : 1), Math.sin(a) * r * (i % 2 ? 0.5 : 1)]);
      }
      ctx.globalAlpha = 1 - p.t / 10;
      ctx.fillStyle = "#e9b949";
      sti(ctx, pt);
      ctx.fill();
    } else if (p.vand) {
      ctx.strokeStyle = `rgba(255,255,255,${1 - p.t / 10})`;
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.ellipse(0, 0, 6 + p.t * 3, 2 + p.t, 0, 0, Math.PI * 2); ctx.stroke();
      if (p.t < 5) {
        ctx.fillStyle = "#e8f4fa";
        for (const d of [-6, 0, 6]) { ctx.beginPath(); ctx.arc(d, -p.t * 4 - Math.abs(d), 2.5, 0, Math.PI * 2); ctx.fill(); }
      }
    } else {
      ctx.fillStyle = `rgba(220,190,130,${1 - p.t / 10})`;
      for (const d of [-8, -3, 3, 8]) { ctx.beginPath(); ctx.arc(d + d * p.t * 0.3, -p.t * 2 + Math.abs(d) * 0.3, 3, 0, Math.PI * 2); ctx.fill(); }
      ctx.fillStyle = "#8e8681";
      ctx.beginPath(); ctx.ellipse(0, 0, 6, 4, 0, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  }

  _tegnBoble(ctx, spil, bo) {
    const x = bo.hvem.x, y = bo.hvem.y - bo.dy;
    ctx.save();
    ctx.font = "20px Haand, sans-serif";
    const linjer = bo.tekst.split("\n");
    const w = Math.max(...linjer.map((t) => ctx.measureText(t).width)) + 24;
    const h = 16 + (linjer.length - 1) * 11;
    ctx.translate(Math.min(spil.B - w / 2 - 6, Math.max(w / 2 + 6, x)), Math.max(70, y));
    ctx.rotate(hash(spil.billede >> 1, 5) * 0.03 - 0.03);
    spil.skygge(ctx, 2, 3);
    ctx.fillStyle = "#f4ecdc";
    sti(ctx, klippetKant([[-w / 2, -h], [w / 2, -h], [w / 2, h], [8, h], [0, h + 10], [-6, h], [-w / 2, h]], 1, 9));
    ctx.fill();
    ctx.shadowColor = "transparent";
    ctx.fillStyle = SORT;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    linjer.forEach((t, i) => ctx.fillText(t, 0, 1 + (i - (linjer.length - 1) / 2) * 22));
    ctx.restore();
  }
}

export default {
  id: "strand",
  nummer: 3,
  titel: "Strandhygge",
  undertitel: "Tomas Sebaki",
  aabner: null, // fx "2027-04-01" for at låse kapitlet op på en dato
  kraever: ["demo", "spar", "sauna"], // låst indtil alle tidligere baner er klaret
  intro: [
    { hvem: "Fortælleren", tekst: "Drengene hygger sig på en strand i Grækenland." },
    { hvem: "Fortælleren", tekst: "Og udsigten... den er helt i top." },
    { hvem: "Fortælleren", tekst: "Hvis nogen ødelægger den: træk slangebøssen ned, sigt og slip!" },
  ],
  outro: (spil, scene) => scene.vandt
    ? [
      { hvem: "Fortælleren", tekst: "Guitaren er smadret, og Tomas Sebaki går grædende hjem." },
      { hvem: "Fortælleren", tekst: "Udsigten er tilbage. Opa!" },
    ]
    : [
      { hvem: "Fortælleren", tekst: "Stenene slap op, og Tomas Sebaki spillede hele eftermiddagen." },
      { hvem: "Fortælleren", tekst: `Prøv igen, og ram guitaren ${TRAEF_FOR_AT_VINDE} gange.` },
    ],
  lavScene: (spil) => new StrandScene(spil),
};
