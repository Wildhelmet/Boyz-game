// Demo-kapitel: lær at gå rundt og saml tre papirstjerner.
// Bruges som skabelon for de rigtige kapitler.

import { OpgaveScene } from "../opgave.js";
import { Kulisse } from "../kulisse.js";
import { Dukke } from "../puppet.js";
import { papStykke, tegnStykke, hash, klippetKant, sti } from "../paper.js";

class DemoScene extends OpgaveScene {
  constructor(spil) {
    super();
    this.kulisse = new Kulisse();
    this.dukke = new Dukke(spil.hoved, { farver: spil.farver, tshirt: spil.karakter && spil.karakter.tshirt });
    this.stjerneForm = papStykke(stjernePunkter(0, 0, 14, 6.5), { farve: "#e9b949", seed: 4 });
    this.stjerner = [];
    this.markoer = null;
    this.jubelTid = 0;
  }

  tilpas(spil) {
    const g = this.kulisse.gulv(spil);
    if (!this._placeret) {
      this._placeret = true;
      this.dukke.x = spil.B * 0.5;
      this.dukke.y = (g.top + g.bund) / 2;
      this.stjerner = [
        { x: spil.B * 0.15, y: g.top + 20 },
        { x: spil.B * 0.85, y: g.top + (g.bund - g.top) * 0.45 },
        { x: spil.B * 0.3, y: g.bund - 10 },
      ].map((s, i) => ({ ...s, id: i, taget: false, pop: 0 }));
    }
  }

  begynd(spil) {
    super.begynd(spil);
    this._opdaterHud(spil);
  }

  _opdaterHud(spil) {
    const n = this.stjerner.filter((s) => s.taget).length;
    this.visHud(spil, `Stjerner: ${n} / ${this.stjerner.length}`);
  }

  tryk(x, y, spil = this._spil) {
    if (!this.aktiv) return;
    const g = this.kulisse.gulv(spil);
    const ty = Math.min(g.bund, Math.max(g.top, y));
    const tx = Math.min(spil.B - 20, Math.max(20, x));
    this.dukke.gaaTil(tx, ty);
    this.markoer = { x: tx, y: ty, tid: 6 };
  }

  start(spil) { this._spil = spil; }

  opdater(dt, spil) {
    const g = this.kulisse.gulv(spil);
    const d = this.dukke;
    d.opdater(dt, spil);
    // Lidt perspektiv: længere nede = tættere på = større
    d.skala = 0.9 + ((d.y - g.top) / (g.bund - g.top)) * 0.3;

    if (this.markoer && --this.markoer.tid <= 0) this.markoer = null;

    for (const s of this.stjerner) {
      if (s.pop > 0) s.pop--;
      if (!s.taget && this.aktiv && Math.hypot(s.x - d.x, s.y - d.y) < 26) {
        s.taget = true;
        s.pop = 4;
        this._opdaterHud(spil);
        if (this.stjerner.every((t) => t.taget)) {
          d.maal = null;
          d.spil("jubel");
          this.jubelTid = 18; // 1,5 sekund
        }
      }
    }
    if (this.jubelTid > 0 && --this.jubelTid === 0) this.klaret();
    if (!this.aktiv && d.anim === "staa" && !this._vinket) {
      // Vink til spilleren under intro
      d.spil("vink");
      this._vinket = true;
    }
  }

  tegn(ctx, spil) {
    this.kulisse.tegn(ctx, spil);

    if (this.markoer) {
      const m = this.markoer;
      ctx.strokeStyle = "rgba(184,68,47,.8)";
      ctx.lineWidth = 3;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(m.x - 6, m.y - 4); ctx.lineTo(m.x + 6, m.y + 4);
      ctx.moveTo(m.x + 6, m.y - 4); ctx.lineTo(m.x - 6, m.y + 4);
      ctx.stroke();
    }

    // Tegn i dybde-rækkefølge (det bagerste først)
    const ting = [
      ...this.stjerner.filter((s) => !s.taget || s.pop > 0).map((s) => ({ y: s.y, tegn: () => this._tegnStjerne(ctx, spil, s) })),
      { y: this.dukke.y, tegn: () => this.dukke.tegn(ctx, spil) },
    ].sort((a, b) => a.y - b.y);
    for (const t of ting) t.tegn();
  }

  _tegnStjerne(ctx, spil, s) {
    // Stjernen hopper op og ned i to stillinger, som en dukke på en pind
    const op = Math.floor(spil.billede / 4 + s.id) % 2 ? -4 : 0;
    ctx.save();
    ctx.fillStyle = "rgba(30,20,10,.2)";
    ctx.beginPath();
    ctx.ellipse(s.x, s.y, 10, 3, 0, 0, Math.PI * 2);
    ctx.fill();
    // Pind
    ctx.strokeStyle = "#7a6347";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(s.x, s.y);
    ctx.lineTo(s.x, s.y - 22 + op);
    ctx.stroke();
    ctx.translate(s.x + hash(spil.billede, s.id) * 0.5, s.y - 34 + op);
    ctx.rotate(hash(spil.billede, s.id + 9) * 0.05);
    if (s.taget) {
      const k = 1 + (4 - s.pop) * 0.35;
      ctx.scale(k, k);
      ctx.globalAlpha = s.pop / 4;
    }
    spil.skygge(ctx, 1.5, 2);
    tegnStykke(ctx, this.stjerneForm);
    ctx.restore();
  }
}

function stjernePunkter(cx, cy, ydre, indre, n = 5) {
  const p = [];
  for (let i = 0; i < n * 2; i++) {
    const a = -Math.PI / 2 + (i / (n * 2)) * Math.PI * 2;
    const r = i % 2 ? indre : ydre;
    p.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]);
  }
  return p;
}

export default {
  id: "demo",
  nummer: 0,
  titel: "Prøvetur",
  undertitel: "Lær at gå rundt",
  aabner: null, // fx "2027-02-01" for at låse kapitlet op på en dato
  intro: [
    { hvem: "Fortælleren", tekst: "Velkommen til Boyz tur 2027! Det her er dig. Flot, ikke?" },
    { hvem: "Fortælleren", tekst: "Tryk et sted på jorden, så går du derhen." },
    { hvem: "Fortælleren", tekst: "Saml de tre papirstjerner for at klare prøveturen." },
  ],
  outro: [
    { hvem: "Fortælleren", tekst: "Sådan! Du kan gå. Det er et godt sted at starte." },
    { hvem: "Fortælleren", tekst: "De rigtige kapitler kommer snart. Hold øje med linket." },
  ],
  lavScene: (spil) => new DemoScene(spil),
};
