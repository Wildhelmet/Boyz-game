// Overkrop: en figur set forfra fra livet og op (til at sidde ved et bord).
// Sort heavy metal-t-shirt med et påfundet bandnavn, og arme der fægter
// med sjove fagter i stopmotion.

import * as lyd from "./lyd.js";
import { papStykke, tegnStykke, trapezPunkter, splitnaal, hash } from "./paper.js";

const GRAD = Math.PI / 180;
export const TSHIRT_SORT = "#211d1e";
export const TSHIRT_SORT_MOERK = "#141112";

// Bandnavnet i "metal"-stil: hvide, høje bogstaver med takker i enderne
// og et lyn under. Tegnes centreret i (x, y) med bredden w.
export function tegnLogo(ctx, tekst, x, y, w) {
  if (!tekst) return;
  ctx.save();
  ctx.translate(x, y);
  ctx.font = `${Math.round(w * 0.36)}px Haand, sans-serif`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  const tw = Math.max(1, ctx.measureText(tekst).width);
  ctx.save();
  ctx.scale(Math.min(1, (w * 0.86) / tw), 1.35);
  ctx.lineWidth = w * 0.05;
  ctx.strokeStyle = "#b8442f";
  ctx.strokeText(tekst, 0, 0);
  ctx.fillStyle = "#efe6d2";
  ctx.fillText(tekst, 0, 0);
  ctx.restore();
  // Takker ud til siderne
  const s = w * 0.07;
  ctx.fillStyle = "#efe6d2";
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(side * w * 0.42, -s);
    ctx.lineTo(side * w * 0.52, 0);
    ctx.lineTo(side * w * 0.42, s);
    ctx.fill();
  }
  // Lyn under navnet
  ctx.fillStyle = "#e9b949";
  const l = w * 0.12;
  ctx.beginPath();
  ctx.moveTo(l * 0.3, l * 1.3);
  ctx.lineTo(-l * 0.5, l * 2.6);
  ctx.lineTo(0, l * 2.6);
  ctx.lineTo(-l * 0.3, l * 3.8);
  ctx.lineTo(l * 0.6, l * 2.3);
  ctx.lineTo(l * 0.05, l * 2.3);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

// ---------- Fagter ----------
// Vinkler i grader for [skulder, albue]. 0 = armen hænger ned.
// Positivt = udad (væk fra kroppen). Albue positiv = bøjer udad/op.
// Hver fagt er en række stillinger: { v: [skulder, albue], h: [skulder, albue] }.

const S = (v, h) => ({ v, h });

export const FAGTER = {
  hvil: [S([12, -25], [12, -25]), S([14, -28], [12, -22])],
  vink: [S([12, -25], [150, 25]), S([12, -25], [150, -25])],
  jubel: [S([155, 15], [155, 15]), S([135, 35], [135, 35])],
  skuldre: [S([55, -110], [55, -110]), S([45, -95], [45, -95])],
  hovedet: [S([150, 125], [150, 125]), S([145, 132], [145, 132])],
  peg: [S([12, -25], [95, 0]), S([12, -25], [100, -8])],
  bank: [S([35, -70], [35, -70]), S([20, -40], [50, -95]), S([50, -95], [20, -40])],
  fejl: [S([110, -40], [70, 60]), S([70, 60], [110, -40])],
  hold: [S([28, -75], [28, -75])], // holder kort foran sig
};

const SJOVE = ["vink", "skuldre", "hovedet", "peg", "bank", "fejl", "jubel"];

export class Overkrop {
  constructor(karakter, { seed = 1, fagt = "hvil" } = {}) {
    this.karakter = karakter;
    this.hoved = karakter.hoveder.glad;
    this.x = 0;
    this.y = 0;            // Livet (bunden af t-shirten)
    this.skala = 1;
    this.seed = seed;
    this.fagt = fagt;
    this.fagtStart = 0;
    this.tilfaeldig = false; // true = skifter selv mellem sjove fagter
    this.lyde = true;        // snakker volapyk, når den fægter
    this._naesteSkift = 0;
    this._byg();
  }

  _byg() {
    const k = this.karakter;
    const hud = (k.farver && k.farver.hud) || "#e0b08a";
    const sd = this.seed * 17;
    const krop = trapezPunkter(44, 38, 50, 7).map(([x, y]) => [x, y - 50]);
    this.krop = papStykke(krop, {
      farve: TSHIRT_SORT, seed: sd + 1,
      efter: (ctx) => tegnLogo(ctx, k.tshirt, 0, -32, 36),
    });
    this.hals = papStykke(trapezPunkter(11, 13, 10, 2).map(([x, y]) => [x, y - 6]), { farve: hud, seed: sd + 2 });
    this.aerme = papStykke(trapezPunkter(13, 11, 14, 4).map(([x, y]) => [x, y - 3]), { farve: TSHIRT_SORT_MOERK, seed: sd + 3 });
    this.underarm = papStykke(trapezPunkter(9, 8, 20, 3).map(([x, y]) => [x, y - 2]), {
      farve: hud, seed: sd + 4,
      efter: (ctx) => {
        ctx.fillStyle = "rgba(120,60,40,.25)";
        ctx.beginPath(); ctx.ellipse(0, 20, 6.5, 7, 0, 0, Math.PI * 2); ctx.fill();
      },
    });
  }

  saetFagt(navn, spil) {
    if (this.fagt !== navn) {
      this.fagt = navn;
      this.fagtStart = spil ? spil.billede : 0;
    }
  }

  opdater(spil) {
    if (!this.tilfaeldig) return;
    if (spil.billede >= this._naesteSkift) {
      const r = (hash(spil.billede, this.seed) + 1) / 2;
      const navn = r < 0.3 ? "hvil" : SJOVE[Math.floor(r * 97) % SJOVE.length];
      this.saetFagt(navn, spil);
      // Pjattet snak (og en prut i ny og næ), når de fægter
      if (navn !== "hvil" && this.lyde) {
        const t = (hash(spil.billede, this.seed + 7) + 1) / 2;
        if (t < 0.07) lyd.prut();
        else if (t < 0.32) lyd.snak(this.karakter.stemme || 220, 3 + Math.floor(t * 6));
      }
      this._naesteSkift = spil.billede + 14 + Math.floor(r * 22);
    }
  }

  tegn(ctx, spil) {
    const b = spil.billede;
    const fagt = FAGTER[this.fagt] || FAGTER.hvil;
    const s = fagt[Math.floor((b - this.fagtStart) / 3) % fagt.length];
    const ryk = (n, st = 1.5) => hash(b, this.seed * 100 + n) * st;

    ctx.save();
    ctx.translate(this.x + ryk(1, 0.4), this.y);
    ctx.scale(this.skala, this.skala);
    spil.skygge(ctx, 1.5 * this.skala, 2 * this.skala);
    const kropV = ryk(2, 1.2) * GRAD;
    ctx.rotate(kropV);

    const arm = (side, [sk, al], nr) => {
      ctx.save();
      ctx.translate(side * 19, -44);
      ctx.rotate(-side * (sk + ryk(nr, 3)) * GRAD);
      // Overarm: ærme + hud
      ctx.save();
      ctx.translate(0, 8);
      tegnStykke(ctx, this.underarm);
      ctx.restore();
      tegnStykke(ctx, this.aerme);
      ctx.translate(0, 19);
      ctx.rotate(-side * (al + ryk(nr + 1, 4)) * GRAD);
      tegnStykke(ctx, this.underarm);
      splitnaal(ctx, 0, 0, 1.8);
      ctx.restore();
    };

    // Arme bag kroppen, når de er nede; foran, når de er oppe
    const foran = (a) => a[0] > 60;
    if (!foran(s.v)) arm(-1, s.v, 10);
    if (!foran(s.h)) arm(1, s.h, 20);
    tegnStykke(ctx, this.krop);
    ctx.save();
    ctx.translate(0, -50);
    tegnStykke(ctx, this.hals);
    ctx.rotate(ryk(5, 2.5) * GRAD);
    const hb = 60, hh = hb * (this.hoved.height / this.hoved.width);
    ctx.drawImage(this.hoved, -hb / 2, -hh + 10, hb, hh);
    ctx.restore();
    if (foran(s.v)) arm(-1, s.v, 10);
    if (foran(s.h)) arm(1, s.h, 20);
    ctx.restore();
  }
}
