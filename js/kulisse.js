// En kulisse (baggrund) bygget af lag af revet papir, som i et dukketeater.
// Den står stille (ingen flimren); kun figurer og småting bevæger sig i stopmotion.

import { lavLaerred, klippetKant, sti, papirTekstur, rng } from "./paper.js";

export const STANDARD_TEMA = {
  himmel: ["#b9cfcf", "#e6d9b8"],
  sol: "#e9b949",
  bakkeBag: "#8fa77a",
  bakkeFor: "#6f8c5b",
  jord: "#b89b6a",
  jordMoerk: "#9d8256",
  trae: "#5d4a36",
  krone: "#557447",
};

export class Kulisse {
  // skaerme = hvor mange skærmbredder kulissen er (til at gå til siden)
  constructor(tema = STANDARD_TEMA, seed = 3, skaerme = 1) {
    this.skaerme = skaerme;
    this.tema = tema;
    this.seed = seed;
    this.udgaver = [];
    this._noegle = "";
  }

  // Hvor figurerne må gå (verdens-y)
  gulv(spil) {
    return { top: spil.H * 0.66, bund: spil.H * 0.92 };
  }

  _byg(spil) {
    const noegle = `${spil.B}x${spil.H}x${spil.dpr}`;
    if (noegle === this._noegle) return;
    this._noegle = noegle;
    this.udgaver = [this._tegnUdgave(spil, this.seed)]; // Én fast udgave: baggrunden må ikke flimre
  }

  _tegnUdgave(spil, seed) {
    const { H } = spil;
    const B = spil.B * this.skaerme;
    const res = spil.skala * spil.dpr;
    const c = lavLaerred(B * res, H * res);
    const ctx = c.getContext("2d");
    ctx.scale(res, res);
    const t = this.tema;
    const r = rng(seed);
    const skygge = (on) => {
      ctx.shadowColor = on ? "rgba(30,20,10,.3)" : "transparent";
      ctx.shadowOffsetX = on ? 2 * res : 0;
      ctx.shadowOffsetY = on ? 3 * res : 0;
      ctx.shadowBlur = 0;
    };

    // Himmel (pap)
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, t.himmel[0]);
    g.addColorStop(1, t.himmel[1]);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, B, H);
    papirTekstur(ctx, B, H, seed, 1.4);

    const lag = (punkter, farve, ru = 2.5) => {
      const kp = klippetKant(punkter, ru, seed + Math.floor(r() * 1000));
      skygge(true);
      sti(ctx, kp);
      ctx.fillStyle = farve;
      ctx.fill();
      skygge(false);
      ctx.save();
      sti(ctx, kp);
      ctx.clip();
      papirTekstur(ctx, B, H, seed + 5, 1);
      ctx.restore();
    };

    // Sol
    const sx = B * 0.76, sy = H * 0.16, sr = 34;
    const solP = [];
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * Math.PI * 2;
      const rr = i % 2 ? sr : sr + 9;
      solP.push([sx + Math.cos(a) * rr, sy + Math.sin(a) * rr]);
    }
    lag(solP, t.sol, 1.2);

    // Skyer
    for (let k = 0; k < 2; k++) {
      const cx = B * (0.15 + k * 0.4), cy = H * (0.12 + k * 0.08);
      const p = [];
      for (let i = 0; i <= 12; i++) {
        const a = Math.PI + (i / 12) * Math.PI;
        p.push([cx + Math.cos(a) * 50, cy + Math.sin(a) * (18 + (i % 3) * 6)]);
      }
      lag(p, "#f1eadb", 2);
    }

    // Bakker
    const bakke = (y0, amp, farve, fase) => {
      const p = [[-10, H + 10]];
      for (let x = -10; x <= B + 10; x += (B + 20) / 8) p.push([x, y0 - Math.sin(x / B * Math.PI * 1.5 + fase) * amp]);
      p.push([B + 10, H + 10]);
      lag(p, farve, 3);
    };
    bakke(H * 0.5, 40, t.bakkeBag, 0.6);

    // Træ
    const tx = B * 0.18, ty = H * 0.62;
    lag([[tx - 6, ty], [tx - 4, ty - 120], [tx + 4, ty - 120], [tx + 7, ty]], t.trae, 1.5);
    const krone = [];
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * Math.PI * 2;
      const rr = 40 + (i % 2 ? 8 : -4);
      krone.push([tx + Math.cos(a) * rr, ty - 140 + Math.sin(a) * rr * 0.85]);
    }
    lag(krone, t.krone, 2.5);

    bakke(H * 0.6, 22, t.bakkeFor, 2.1);

    // Jord
    lag([[-10, H * 0.64], [B * 0.3, H * 0.63], [B * 0.7, H * 0.645], [B + 10, H * 0.635], [B + 10, H + 10], [-10, H + 10]], t.jord, 2);
    // Græstotter og sten
    skygge(false);
    const rg = rng(this.seed); // Samme placering i begge udgaver
    for (let i = 0; i < 18; i++) {
      const x = rg() * B, y = H * 0.66 + rg() * H * 0.3;
      ctx.fillStyle = rg() > 0.4 ? t.jordMoerk : "rgba(90,110,60,.7)";
      ctx.beginPath();
      ctx.moveTo(x - 5, y);
      ctx.lineTo(x - 2, y - 7);
      ctx.lineTo(x, y - 2);
      ctx.lineTo(x + 3, y - 8);
      ctx.lineTo(x + 5, y);
      ctx.closePath();
      ctx.fill();
    }
    return c;
  }

  tegn(ctx, spil) {
    this._byg(spil);
    // Skift udgave hvert 3. billede (let "boil" i baggrunden)
    const u = this.udgaver[Math.floor(spil.billede / 3) % this.udgaver.length];
    ctx.drawImage(u, 0, 0, spil.B * this.skaerme, spil.H);
  }
}
