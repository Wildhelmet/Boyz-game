// Kapitel: "Saunagus" – de fem drenge sidder i saunaen.
// Saunadamen kommer ind og smider vand på ovnen. Det bliver VILDT varmt:
// hovederne bliver røde og svulmer op. Tryk hurtigt på den store øl for at
// køle dem ned. Er man for langsom, eksploderer hovederne.

import { OpgaveScene } from "../opgave.js";
import { Overkrop } from "../overkrop.js";
import * as lyd from "../lyd.js";
import { papStykke, tegnStykke, trapezPunkter, ellipsePunkter, splitnaal, hash, lavLaerred, klippetKant, sti, papirTekstur, rng } from "../paper.js";

// ---------- Indstillinger (ret her for at gøre det lettere/sværere) ----------
const TRYK_FOR_AT_VINDE = 20;   // Så mange tryk på øllen skal der til
const VARME_START = 0.3;        // Varmen når øllen dukker op (0-1)
const VARME_STIGER = 0.24;      // Så meget varmen stiger pr. sekund
const VARME_PR_TRYK = 0.03;     // Så meget ét tryk køler ned
// Med disse tal skal man trykke ca. 4 gange i sekundet.

const GRAD = Math.PI / 180;
const SORT = "#2b231f";

// ---------- Kulissen: en træsauna af pap ----------

class Sauna {
  constructor() { this.lag = null; this._noegle = ""; }

  // del: "bag" (væg, gulv), "oevre" (øverste bænk), "nedre" (nederste bænk), "ovn"
  tegn(ctx, spil, lay, del) {
    const noegle = `${spil.B}x${spil.H}x${spil.dpr}`;
    if (noegle !== this._noegle) {
      this._noegle = noegle;
      this.lag = {};
      for (const d of ["bag", "oevre", "nedre", "ovn"]) this.lag[d] = this._byg(spil, lay, d);
    }
    ctx.drawImage(this.lag[del], 0, 0, spil.B, spil.H);
  }

  _byg(spil, lay, del) {
    const { B, H } = spil;
    const res = spil.skala * spil.dpr;
    const c = lavLaerred(B * res, H * res);
    const ctx = c.getContext("2d");
    ctx.scale(res, res);
    const skygge = (on) => {
      ctx.shadowColor = on ? "rgba(30,15,5,.35)" : "transparent";
      ctx.shadowOffsetX = on ? 2 * res : 0;
      ctx.shadowOffsetY = on ? 3 * res : 0;
      ctx.shadowBlur = 0;
    };
    const stykke = (punkter, farve, seed, ru = 1.6, tekstur = 1.2) => {
      const kp = klippetKant(punkter, ru, seed);
      skygge(true);
      sti(ctx, kp);
      ctx.fillStyle = farve;
      ctx.fill();
      skygge(false);
      ctx.save();
      sti(ctx, kp);
      ctx.clip();
      papirTekstur(ctx, B, H, seed + 3, tekstur);
      ctx.restore();
      return kp;
    };
    // Vandrette brædder (bænke)
    const planke = (x1, x2, y, h, farve, seed) => {
      const kp = stykke([[x1, y], [x2, y], [x2, y + h], [x1, y + h]], farve, seed);
      ctx.strokeStyle = "rgba(70,40,20,.35)";
      ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(x1 + 4, y + h * 0.55); ctx.lineTo(x2 - 4, y + h * 0.5); ctx.stroke();
      return kp;
    };
    // Lodrette lister under en bænk
    const lister = (x1, x2, top, bund, seed) => {
      const r = rng(seed);
      stykke([[x1, top], [x2, top], [x2, bund], [x1, bund]], "#6e4526", seed, 1.2, 1.5);
      for (let x = x1 + 6; x < x2 - 10; x += 22) {
        stykke([[x, top], [x + 15, top], [x + 15, bund], [x, bund]], r() > 0.5 ? "#b98352" : "#ad7848", seed + x, 1, 1);
      }
    };
    // Håndklæde over skødet
    const haandklaede = (x, y, bred, farve, seed) => {
      stykke([[x - bred / 2, y - 12], [x + bred / 2, y - 12], [x + bred / 2 + 4, y + 10], [x - bred / 2 - 4, y + 10]], "#f1ece2", seed, 1.4, 0.8);
      ctx.fillStyle = farve;
      ctx.fillRect(x - bred / 2 + 1, y - 7, bred - 2, 3);
      ctx.fillRect(x - bred / 2 + 1, y + 2, bred - 2, 3);
    };

    if (del === "bag") {
      // Træpanel på væggen
      ctx.fillStyle = "#c08a55";
      ctx.fillRect(0, 0, B, H);
      const r = rng(7);
      for (let x = -4, i = 0; x < B; x += 26, i++) {
        ctx.fillStyle = ["#c79260", "#b98352", "#cc9a68", "#b47d4c"][i % 4];
        ctx.fillRect(x + 1, 0, 24, H);
        ctx.strokeStyle = "rgba(90,50,25,.45)";
        ctx.lineWidth = 1.2;
        ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke();
        // Knaster i træet
        for (let k = 0; k < 2; k++) {
          if (r() > 0.6) continue;
          ctx.strokeStyle = "rgba(110,60,25,.35)";
          ctx.beginPath(); ctx.ellipse(x + 13, r() * H, 3, 5, 0, 0, Math.PI * 2); ctx.stroke();
        }
      }
      papirTekstur(ctx, B, H, 11, 1.4);
      // Loftsbjælke
      stykke([[-10, -10], [B + 10, -10], [B + 10, lay.loft], [-10, lay.loft + 4]], "#7a4a28", 12, 2);
      // Lille lampe i hjørnet med varmt lys
      const lx = B * 0.08, ly = lay.loft + 22;
      const g = ctx.createRadialGradient(lx, ly, 4, lx, ly, H * 0.45);
      g.addColorStop(0, "rgba(255,220,150,.4)");
      g.addColorStop(1, "rgba(255,200,120,0)");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, B, H);
      stykke([[lx - 16, ly - 14], [lx + 16, ly - 14], [lx + 12, ly + 12], [lx - 12, ly + 12]], "#e9c27a", 13, 1);
      ctx.strokeStyle = "#7a4a28";
      ctx.lineWidth = 2.5;
      for (const dx of [-9, 0, 9]) { ctx.beginPath(); ctx.moveTo(lx + dx, ly - 14); ctx.lineTo(lx + dx * 0.8, ly + 12); ctx.stroke(); }
      // Gulv
      stykke([[-10, lay.gulv], [B + 10, lay.gulv - 3], [B + 10, H + 10], [-10, H + 10]], "#8a5a34", 14, 2);
      ctx.strokeStyle = "rgba(50,25,10,.35)";
      for (let y = lay.gulv + 14; y < H; y += 16) {
        ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(B, y + 2); ctx.stroke();
      }
      // Den øverste bænks lister (bag de nederste drenge)
      lister(-10, B + 10, lay.oevre.y + 12, lay.gulv, 20);
      return c;
    }

    if (del === "oevre") {
      planke(-10, B + 10, lay.oevre.y - 4, 18, "#d39f6b", 30);
      lay.oevre.pladser.forEach((p, i) => haandklaede(p.x, lay.oevre.y, 52, ["#4f7ea3", "#b8442f", "#5d7a4a"][i % 3], 31 + i));
      return c;
    }

    if (del === "nedre") {
      lister(-10, lay.nedreSlut, lay.nedre.y + 12, lay.gulv + 4, 40);
      planke(-10, lay.nedreSlut, lay.nedre.y - 4, 18, "#d9a874", 41);
      lay.nedre.pladser.forEach((p, i) => haandklaede(p.x, lay.nedre.y, 56, ["#c98a2e", "#7a5a8c"][i % 2], 42 + i));
      return c;
    }

    if (del === "ovn") {
      const o = lay.ovn;
      const x1 = o.x - o.b / 2, x2 = o.x + o.b / 2, top = o.bund - o.h;
      // Ben
      for (const x of [x1 + 8, x2 - 8]) stykke([[x - 4, o.bund - 10], [x + 4, o.bund - 10], [x + 4, o.bund + 4], [x - 4, o.bund + 4]], "#2a2625", 50 + x, 1);
      // Kassen
      stykke([[x1, top], [x2, top], [x2, o.bund - 8], [x1, o.bund - 8]], "#4a4442", 51, 1.6);
      // Låge
      stykke([[x1 + 14, top + 34], [x2 - 14, top + 34], [x2 - 14, top + 74], [x1 + 14, top + 74]], "#2f2a29", 52, 1.2);
      // Gitter i lågen
      ctx.strokeStyle = "#6b6260";
      ctx.lineWidth = 2;
      for (let x = x1 + 22; x < x2 - 18; x += 9) { ctx.beginPath(); ctx.moveTo(x, top + 40); ctx.lineTo(x, top + 68); ctx.stroke(); }
      // Rækværk om stenene
      stykke([[x1 - 4, top - 4], [x2 + 4, top - 4], [x2 + 4, top + 6], [x1 - 4, top + 6]], "#5a5250", 53, 1);
      // Stenene
      const r = rng(54);
      for (let i = 0; i < 16; i++) {
        const sx = x1 + 6 + r() * (o.b - 12), sy = top - 4 - r() * 16 + Math.abs(sx - o.x) * 0.25;
        const rr = 6 + r() * 5;
        stykke(ellipsePunkter(sx, sy, rr, rr * 0.75, 10), ["#7d7672", "#69625f", "#8e8681", "#5c5552"][i % 4], 55 + i, 1);
      }
      return c;
    }
    return c;
  }
}

// ---------- Saunadamen ----------

function damensHoved() {
  const B = 150, H = 180;
  const c = lavLaerred(B, H);
  const ctx = c.getContext("2d");
  // Hvid papirkant
  sti(ctx, klippetKant(ellipsePunkter(B / 2, 100, 66, 74, 40), 2.5, 71));
  ctx.fillStyle = "#f4ecdc"; ctx.fill();
  // Hårknude
  sti(ctx, klippetKant(ellipsePunkter(B / 2, 34, 34, 30, 24), 2, 72));
  ctx.fill();
  sti(ctx, klippetKant(ellipsePunkter(B / 2, 34, 26, 22, 20), 1.6, 73));
  ctx.fillStyle = "#c7c2c0"; ctx.fill();
  // Ansigt
  const ansigt = klippetKant(ellipsePunkter(B / 2, 104, 56, 64, 40), 2, 74);
  sti(ctx, ansigt);
  ctx.fillStyle = "#eab896"; ctx.fill();
  ctx.save();
  ctx.clip();
  papirTekstur(ctx, B, H, 75, 1.5);
  // Gråt hår, redt tilbage
  ctx.fillStyle = "#c7c2c0";
  sti(ctx, klippetKant([[0, 0], [B, 0], [B, 92], [118, 66], [92, 58], [58, 58], [32, 66], [0, 92]], 2.5, 76));
  ctx.fill();
  ctx.restore();
  // Stribet pandebånd (håndklæde-farve)
  ctx.fillStyle = "#e58f9e";
  sti(ctx, klippetKant([[24, 60], [126, 60], [124, 72], [26, 72]], 1.2, 77));
  ctx.fill();
  // Øjne (glade, lukkede), kinder, smil
  ctx.strokeStyle = ctx.fillStyle = SORT;
  ctx.lineWidth = 5;
  ctx.lineCap = "round";
  for (const x of [52, 98]) { ctx.beginPath(); ctx.arc(x, 104, 9, Math.PI * 1.1, Math.PI * 1.9); ctx.stroke(); }
  ctx.fillStyle = "rgba(200,70,60,.45)";
  for (const x of [40, 110]) { ctx.beginPath(); ctx.arc(x, 128, 12, 0, Math.PI * 2); ctx.fill(); }
  ctx.fillStyle = "#8a2f2a";
  ctx.beginPath(); ctx.arc(B / 2, 132, 20, 0.05 * Math.PI, 0.95 * Math.PI); ctx.closePath(); ctx.fill();
  // Øreringe
  ctx.fillStyle = "#e9b949";
  for (const x of [19, 131]) { ctx.beginPath(); ctx.arc(x, 128, 5, 0, Math.PI * 2); ctx.fill(); }
  sti(ctx, ansigt);
  ctx.lineWidth = 2;
  ctx.strokeStyle = "rgba(40,25,15,.5)";
  ctx.stroke();
  return c;
}

class Dame {
  constructor() {
    this.x = -60;
    this.y = 600;
    this.skala = 1.15;
    this.retning = 1;
    this.pose = "staa";
    this.poseStart = 0;
    this.maal = null;
    this.fart = 80;
    const hud = "#eab896";
    const o = (farve, seed, efter) => ({ farve, seed, efter });
    this.hoved = damensHoved();
    this.ben = papStykke(trapezPunkter(13, 10, 58, 4).map(([x, y]) => [x, y - 2]), o(hud, 81, (ctx) => {
      // Badesandal
      ctx.fillStyle = "#4f7ea3";
      ctx.fillRect(-7, 52, 20, 7);
    }));
    this.skuldre = papStykke(trapezPunkter(40, 46, 20, 6).map(([x, y]) => [x, y - 152]), o(hud, 82));
    this.krop = papStykke(trapezPunkter(48, 56, 82, 5).map(([x, y]) => [x, y - 138]), o("#e58f9e", 83, (ctx) => {
      // Striber på håndklædet og en ombøjet kant
      ctx.fillStyle = "rgba(255,255,255,.75)";
      for (const y of [-110, -84, -70]) ctx.fillRect(-30, y, 60, 4);
      ctx.fillStyle = "rgba(160,60,80,.35)";
      ctx.fillRect(-30, -138, 60, 8);
    }));
    this.hals = papStykke(trapezPunkter(13, 15, 14, 3).map(([x, y]) => [x, y - 164]), o(hud, 84));
    this.overarm = papStykke(trapezPunkter(12, 11, 30, 4).map(([x, y]) => [x, y - 3]), o(hud, 85));
    this.underarm = papStykke(trapezPunkter(11, 9, 26, 3).map(([x, y]) => [x, y - 2]), o(hud, 86, (ctx) => {
      ctx.fillStyle = hud;
      ctx.beginPath(); ctx.ellipse(0, 26, 6.5, 7, 0, 0, Math.PI * 2); ctx.fill();
    }));
    // Træspand med vand
    this.spand = papStykke(trapezPunkter(30, 23, 26, 3).map(([x, y]) => [x, y + 6]), o("#a0703c", 87, (ctx) => {
      ctx.fillStyle = "#6b6260";
      ctx.fillRect(-16, 10, 32, 3);
      ctx.fillRect(-16, 24, 32, 3);
      ctx.fillStyle = "#7fb2d6";
      ctx.beginPath(); ctx.ellipse(0, 8, 13, 3, 0, 0, Math.PI * 2); ctx.fill();
    }));
    // Øse: langt skaft med en lille kop for enden
    this.oese = papStykke([[-2.5, 0], [2.5, 0], [2.5, 46], [8, 46], [8, 58], [-8, 58], [-8, 46], [-2.5, 46]], o("#c18a50", 88));
  }

  gaaTil(x) {
    this.maal = x;
    this.retning = x > this.x ? 1 : -1;
    this.saetPose("gaa");
  }

  saetPose(p, spil) {
    this.pose = p;
    this.poseStart = spil ? spil.billede : null;
  }

  // Hvor øsens kop er i verden ved kastets top
  oesePunkt() {
    return { x: this.x + this.retning * 55 * this.skala, y: this.y - 230 * this.skala };
  }

  opdater(dt, spil) {
    if (this.poseStart === null) this.poseStart = spil.billede;
    if (this.maal !== null) {
      const d = this.maal - this.x;
      const trin = this.fart * dt;
      if (Math.abs(d) <= trin) {
        this.x = this.maal;
        this.maal = null;
        this.saetPose("staa", spil);
      } else {
        this.x += Math.sign(d) * trin;
        const i = Math.floor((spil.billede - this.poseStart) / 2);
        if (i !== this._sidst && i % 2 === 0) lyd.skridt();
        this._sidst = i;
      }
    }
  }

  tegn(ctx, spil) {
    const b = spil.billede;
    const t = b - (this.poseStart ?? b);
    const ryk = (n, st = 1.3) => hash(b, 700 + n) * st;
    let benV = 0, benH = 0, bob = 0, armV = [-12, -20], armH = [8, -6];
    if (this.pose === "gaa") {
      const i = Math.floor(t / 2) % 4;
      const sving = [22, 8, -22, -8][i];
      benV = sving; benH = -sving;
      bob = [0, -2.5, 0, -2.5][i];
      armV = [-12 - sving * 0.4, -20];
      armH = [8 + sving * 0.3, -6];
    } else if (this.pose === "kast") {
      const i = Math.min(4, Math.floor(t / 2));
      armV = [[30, -40], [-20, -50], [-95, -30], [-140, -8], [-130, -15]][i];
    }

    ctx.save();
    ctx.translate(this.x + ryk(1, 0.5), this.y);
    ctx.scale(this.skala, this.skala);
    ctx.fillStyle = "rgba(30,15,5,.25)";
    ctx.beginPath(); ctx.ellipse(0, 0, 30, 6, 0, 0, Math.PI * 2); ctx.fill();
    ctx.scale(this.retning, 1);
    ctx.translate(0, bob);
    spil.skygge(ctx, 1.5 * this.skala, 2 * this.skala);

    const ben = (v, x, n) => {
      ctx.save();
      ctx.translate(x, -60);
      ctx.rotate((v + ryk(n, 2)) * GRAD);
      tegnStykke(ctx, this.ben);
      splitnaal(ctx, 0, 2, 2);
      ctx.restore();
    };
    const arm = ([sk, al], x, n, ting) => {
      ctx.save();
      ctx.translate(x, -146);
      ctx.rotate((sk + ryk(n, 2)) * GRAD);
      tegnStykke(ctx, this.overarm);
      ctx.translate(0, 28);
      ctx.rotate((al + ryk(n + 1, 3)) * GRAD);
      tegnStykke(ctx, this.underarm);
      splitnaal(ctx, 0, 0, 2);
      ctx.translate(0, 26);
      ting();
      ctx.restore();
    };

    ben(benH, -8, 10);
    // Bageste arm holder spanden (spanden hænger lodret)
    arm(armH, -16, 20, () => {
      ctx.rotate(-(armH[0] + armH[1]) * GRAD);
      tegnStykke(ctx, this.spand);
    });
    ben(benV, 8, 30);
    tegnStykke(ctx, this.skuldre);
    tegnStykke(ctx, this.krop);
    tegnStykke(ctx, this.hals);
    ctx.save();
    ctx.translate(0, -164);
    ctx.rotate(ryk(40, 2) * GRAD);
    const hb = 50, hh = hb * (this.hoved.height / this.hoved.width);
    ctx.drawImage(this.hoved, -hb / 2 + 3, -hh + 8, hb, hh);
    if (this.graeder) {
      // Tårer der springer ud til siderne
      ctx.shadowColor = "transparent";
      ctx.fillStyle = "#7fb2d6";
      const f = Math.floor(b / 2) % 3;
      for (const side of [-1, 1]) {
        for (let i = 0; i < 2; i++) {
          const k = f + i * 3;
          const x = 3 + side * (14 + k * 4), y = -hh * 0.42 + k * k * 0.8;
          ctx.beginPath(); ctx.ellipse(x, y, 2.5, 3.5, 0, 0, Math.PI * 2); ctx.fill();
        }
      }
    }
    ctx.restore();
    // Forreste arm med øsen
    arm(armV, 16, 50, () => tegnStykke(ctx, this.oese));
    ctx.restore();
  }
}

// ---------- Øllen ----------

const FLASKE = [[-44, 0], [44, 0], [48, -8], [48, -165], [40, -190], [24, -210], [17, -225], [17, -276], [20, -279], [20, -290],
  [-20, -290], [-20, -279], [-17, -276], [-17, -225], [-24, -210], [-40, -190], [-48, -165], [-48, -8]];
const FLASKE_TOP = -250; // Hvor høj øllen står, når flasken er fuld

function lavFlaske() {
  const glans = (ctx) => {
    ctx.fillStyle = "rgba(255,255,255,.22)";
    ctx.fillRect(-36, -180, 9, 170);
    ctx.fillRect(-12, -270, 5, 50);
  };
  return {
    tom: papStykke(FLASKE, { farve: "#4a2e12", seed: 91, efter: glans }),
    fuld: papStykke(FLASKE, { farve: "#d99a2b", seed: 91, efter: glans }),
    etiket: papStykke(trapezPunkter(84, 84, 74, 6).map(([x, y]) => [x, y - 150]), {
      farve: "#f1e6cc", seed: 92,
      efter: (ctx) => {
        ctx.fillStyle = "#b8442f";
        ctx.fillRect(-42, -150, 84, 10);
        ctx.fillRect(-42, -86, 84, 10);
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillStyle = "#b8442f";
        ctx.font = "34px Haand, sans-serif";
        ctx.fillText("GUS", 0, -116);
        ctx.fillStyle = SORT;
        ctx.font = "11px Haand, sans-serif";
        ctx.fillText("SAUNA-PILSNER", 0, -97);
      },
    }),
    kapsel: papStykke([[-21, -288], [21, -288], [22, -296], [-22, -296]], { farve: "#e9b949", seed: 93, ru: 1.2 }),
  };
}

function skyForm(seed) {
  const r = rng(seed);
  const p = [];
  for (let i = 0; i < 18; i++) {
    const a = (i / 18) * Math.PI * 2;
    const rr = 1 + (i % 2 ? 0.12 : -0.05) + r() * 0.12;
    p.push([Math.cos(a) * 34 * rr, Math.sin(a) * 22 * rr]);
  }
  return papStykke(p, { farve: "#f6f1ea", seed, kant: "rgba(120,100,90,.35)" });
}

// ---------- Scenen ----------

class SaunaScene extends OpgaveScene {
  constructor(spil) {
    super();
    this.sauna = new Sauna();
    this.mig = spil.karakter;
    const alle = spil.karakterer && spil.karakterer.length ? spil.karakterer : [this.mig];
    // Spilleren sidder forrest; de andre fylder op
    const andre = alle.filter((k) => k.id !== this.mig.id);
    this.drenge = [...andre.slice(0, 3), this.mig, ...andre.slice(3)].map((k, i) => {
      const o = new Overkrop(k, { seed: i + 3, bar: true });
      o.tilfaeldig = true;
      return o;
    });
    this.dame = new Dame();
    this.flaske = lavFlaske();
    if (document.fonts) document.fonts.load("20px Haand").then(() => { this.flaske = lavFlaske(); });
    this.skyformer = [skyForm(101), skyForm(102), skyForm(103)];
    this.fase = "hygge";
    this.faseStart = 0;
    this.varme = 0;
    this.damp = 0;
    this.antalTryk = 0;
    this.skyer = [];
    this.draaber = [];
    this.stumper = [];
    this.brag = [];
    this.skum = [];
    this.boble = null;
    this.flaskePop = -1;
    this.wobble = 0;
    this.vandt = false;
    this.paaskeaeg = false;
    this.kast = 0;
    this.kastFlasker = [];   // flasker drengene kaster efter damen (påskeæg)
    this.lilleFlaske = papStykke(FLASKE.map(([x, y]) => [x * 0.12, y * 0.12 + 17]), { farve: "#4a2e12", seed: 94 });
  }

  tilpas(spil) {
    const { B, H } = spil;
    const oevreY = H * 0.42, nedreY = H * 0.63;
    this.lay = {
      loft: H * 0.06,
      gulv: H * 0.83,
      oevre: { y: oevreY, pladser: [0.2, 0.5, 0.8].map((f) => ({ x: B * f })) },
      nedre: { y: nedreY, pladser: [0.15, 0.4].map((f) => ({ x: B * f })) },
      nedreSlut: B * 0.56,
      ovn: { x: B * 0.83, bund: H * 0.88, b: 82, h: 104 },
      dameX: B * 0.56,
      dameY: H * 0.955,
      flaske: { x: B * 0.6, bund: H * 0.975, s: Math.min(1, (H * 0.5) / 300) },
      termo: { x: B - 20, top: H * 0.45, bund: H * 0.6 },
    };
    this.lay.sten = { x: this.lay.ovn.x, y: this.lay.ovn.bund - this.lay.ovn.h - 10 };
    const pladser = [...this.lay.oevre.pladser.map((p) => ({ ...p, y: oevreY + 4, s: 0.95 })),
      ...this.lay.nedre.pladser.map((p) => ({ ...p, y: nedreY + 4, s: 1.05 }))];
    this.drenge.forEach((o, i) => {
      const p = pladser[i] || pladser[0];
      o.x = p.x; o.y = p.y; o.skala = p.s;
    });
    this.dame.y = this.lay.dameY;
    this.sauna._noegle = ""; // byg kulissen igen med de nye mål
  }

  start(spil) { this._spil = spil; }

  begynd(spil) {
    super.begynd(spil);
    this.visHud(spil, "Puha, hvem kommer der?");
    this._fase("dameInd", spil);
    this.dame.x = -60;
    this.dame.gaaTil(this.lay.dameX);
  }

  _fase(f, spil) {
    this.fase = f;
    this.faseStart = spil.billede;
  }

  _snak(tekst, x, y, tid = 22) {
    this.boble = { tekst, x, y, tid };
  }

  tryk(x, y, spil = this._spil) {
    if (!this.aktiv) return;
    if (this.fase === "dameInd" || this.fase === "gus") return this._trykDame(x, y, spil);
    if (this.fase !== "oel" || this.flaskePop < 6) return;
    const f = this.lay.flaske;
    if (Math.abs(x - f.x) > 70 * f.s || y < f.bund - 310 * f.s || y > f.bund + 20) return;
    this.antalTryk++;
    this.varme = Math.max(0.05, this.varme - VARME_PR_TRYK);
    this.wobble = 3;
    lyd.glug();
    // Skum der sprøjter op af flasken
    for (let i = 0; i < 3; i++) {
      this.skum.push({ x: f.x + (Math.random() - 0.5) * 10 * f.s, y: f.bund - 295 * f.s,
        vx: (Math.random() - 0.5) * 80, vy: -120 - Math.random() * 100, t: 8 });
    }
    this.visHud(spil, `Tryk på øllen! ${this.antalTryk} / ${TRYK_FOR_AT_VINDE}`);
    if (this.antalTryk >= TRYK_FOR_AT_VINDE) this._koel(spil);
  }

  // Påskeæg: er man hurtig og trykker på damen, kaster drengene flasker efter hende
  _trykDame(x, y, spil) {
    const d = this.dame;
    if (Math.abs(x - d.x) > 45 * d.skala || y > d.y + 10 || y < d.y - 260 * d.skala) return;
    this.dameTraeffere = (this.dameTraeffere || 0) + 1;
    const kaster = this.drenge[(this.dameTraeffere * 2 + 1) % this.drenge.length];
    kaster.saetFagt("peg", spil);
    lyd.snak(kaster.karakter.stemme || 220, 2);
    const tid = 0.45;
    const mx = d.x + (Math.random() - 0.5) * 20, my = d.y - 200 * d.skala;
    const fx = kaster.x, fy = kaster.y - 70 * kaster.skala;
    this.kastFlasker.push({ x: fx, y: fy, vx: (mx - fx) / tid, vy: (my - fy) / tid - 0.5 * 900 * tid,
      rot: 0, vr: 14 * (Math.random() > 0.5 ? 1 : -1), mx, my, tid: 0, nr: this.dameTraeffere });
  }

  _flaskeRammer(f, spil) {
    lyd.bonk();
    this.brag.push({ x: f.x, y: f.y, r: 26, t: 4, tekst: "BONK!" });
    if (f.nr === 1) this._snak("Av!", this.dame.x, this.dame.y - 290 * this.dame.skala, 14);
    if (f.nr === 2) this._snak("Hold så op!", this.dame.x, this.dame.y - 290 * this.dame.skala, 14);
    if (f.nr >= 3 && this.fase !== "flasker") {
      this._fase("flasker", spil);
      this.paaskeaeg = true;
      this.flaskePop = -1; // øllen behøves ikke
      this.dame.graeder = true;
      this.dame.saetPose("staa", spil);
      this.dame.fart = 190;
      this.dame.gaaTil(-80);
      this._snak("Buhuuu!", this.dame.x, this.dame.y - 290 * this.dame.skala, 24);
      lyd.graad(300);
      this.visHud(spil, "Ud med hende!");
      setTimeout(() => lyd.vandt(), 700);
      this.drenge.forEach((o) => {
        o.hoved = o.karakter.hoveder.vinder;
        o.tilfaeldig = false;
        o.saetFagt("jubel", spil);
      });
    }
  }

  _hedt(spil) {
    // Første sprøjt vand: drengene får taber-ansigter og fægter
    const fagter = ["hovedet", "skuldre", "vink", "hovedet", "fejl"];
    this.drenge.forEach((o, i) => {
      o.tilfaeldig = false;
      o.hoved = o.karakter.hoveder.taber;
      o.saetFagt(fagter[i % fagter.length], spil);
    });
  }

  _koel(spil) {
    this._fase("koel", spil);
    lyd.aah();
    setTimeout(() => lyd.vandt(), 500);
    this.visHud(spil, "Skål! Ahhh...");
    this.drenge.forEach((o) => {
      o.hoved = o.karakter.hoveder.vinder;
      o.saetFagt("jubel", spil);
    });
  }

  _boom(spil) {
    this._fase("boom", spil);
    this.visHud(spil, "Åh nej!");
  }

  _eksploder(o) {
    const h = o.hovedInfo();
    o.udenHoved = true;
    lyd.bang();
    const r = rng(Math.floor(Math.random() * 1e6));
    const kol = 3, rk = 4;
    for (let i = 0; i < kol; i++) for (let j = 0; j < rk; j++) {
      const cx = (i + 0.5) / kol * h.b - h.b / 2, cy = (j + 0.5) / rk * h.h - h.h / 2;
      const rad = Math.max(h.b / kol, h.h / rk) * 0.75;
      const poly = [];
      for (let k = 0; k < 6; k++) {
        const a = (k / 6) * Math.PI * 2 + r() * 0.5;
        poly.push([Math.cos(a) * rad * (0.7 + r() * 0.4), Math.sin(a) * rad * (0.7 + r() * 0.4)]);
      }
      const ud = Math.atan2(cy, cx);
      const fart = 120 + r() * 200;
      this.stumper.push({ x: h.x + cx, y: h.y + cy, cx, cy, poly, billede: h.billede, b: h.b, h: h.h,
        vx: Math.cos(ud) * fart + (r() - 0.5) * 60, vy: Math.sin(ud) * fart - 160 - r() * 120,
        rot: 0, vr: (r() - 0.5) * 12 });
    }
    this.brag.push({ x: h.x, y: h.y, r: h.b * 0.7, t: 5 });
    // Røgsky over halsen
    this.skyer.push({ x: h.x, y: h.y + h.h * 0.3, s: 0.6, vy: -25, vx: 0, t: 0, liv: 30, form: 0, graa: true });
  }

  opdater(dt, spil) {
    const b = spil.billede;
    const t = b - this.faseStart;
    const lay = this.lay;
    for (const o of this.drenge) o.opdater(spil);
    this.dame.opdater(dt, spil);
    if (this.boble && --this.boble.tid <= 0) this.boble = null;

    if (this.fase === "dameInd" && this.dame.maal === null) {
      this._fase("gus", spil);
      this.visHud(spil, "Saunagus!");
      this.dame.retning = 1;
      this._snak("Så er der gus, drenge!", this.dame.x, this.dame.y - 290 * this.dame.skala, 20);
    } else if (this.fase === "gus" && !this.dame.graeder) {
      // Tre øser vand på stenene
      if (t === 20 || t === 36 || t === 52) this.dame.saetPose("kast", spil);
      if (t === 25 || t === 41 || t === 57) {
        const p = this.dame.oesePunkt();
        for (let i = 0; i < 6; i++) {
          const tid = 0.45 + i * 0.03;
          const mx = lay.sten.x + (Math.random() - 0.5) * 30, my = lay.sten.y;
          this.draaber.push({ x: p.x, y: p.y, vx: (mx - p.x) / tid, vy: (my - p.y) / tid - 0.5 * 900 * tid, rammer: my });
        }
      }
      if (t === 30 || t === 46) this.dame.saetPose("staa", spil);
      if (t === 66) {
        this._snak("Hyg jer!", this.dame.x, this.dame.y - 290 * this.dame.skala, 16);
        this.dame.gaaTil(-70);
        this.dame.fart = 110;
        this._fase("dameUd", spil);
      }
    } else if (this.fase === "dameUd") {
      this.varme = Math.min(VARME_START, this.varme + 0.05 * dt);
      if (this.dame.x < spil.B * 0.3) {
        this._fase("oel", spil);
        this.flaskePop = 0;
        this.varme = Math.max(this.varme, VARME_START);
        this.visHud(spil, `Tryk på øllen! 0 / ${TRYK_FOR_AT_VINDE}`);
      }
    } else if (this.fase === "oel") {
      if (this.flaskePop >= 6) this.varme += VARME_STIGER * dt;
      if (this.varme >= 1) { this.varme = 1; this._boom(spil); }
    } else if (this.fase === "koel") {
      this.varme = Math.max(0, this.varme - 0.7 * dt);
      this.damp = Math.max(0, this.damp - 0.6 * dt);
      if (t === 36) { this.vandt = true; this.klaret(); }
    } else if (this.fase === "boom") {
      // Hovederne eksploderer ét for ét. Jewis hoved kan tåle det (med vilje).
      const ofre = this.drenge.filter((o) => o.karakter.id !== "jewi");
      const n = Math.floor((t - 1) / 4);
      if ((t - 1) % 4 === 0 && n < ofre.length) this._eksploder(ofre[n]);
      const jewi = this.drenge.find((o) => o.karakter.id === "jewi");
      if (jewi && t === ofre.length * 4 + 2) {
        const h = jewi.hovedInfo();
        this._snak("Jeg kan ta' det!", h.x, h.y - h.h / 2 - 26, 30);
      }
      if (t === ofre.length * 4 + 6) lyd.tabte();
      if (t === (jewi ? 60 : 48)) { this.vandt = false; this.klaret(); }
    } else if (this.fase === "flasker") {
      // Påskeæg: damen er ramt af tre flasker og stikker grædende af
      this.varme = Math.max(0, this.varme - 0.7 * dt);
      this.damp = Math.max(0, this.damp - 0.6 * dt);
      if (t === 40) { this.vandt = true; this.klaret(); }
    }
    if (this.flaskePop >= 0 && this.flaskePop < 20) this.flaskePop++;
    if (this.wobble > 0) this.wobble--;

    for (const f of this.kastFlasker) {
      f.vy += 900 * dt;
      f.x += f.vx * dt;
      f.y += f.vy * dt;
      f.rot += f.vr * dt;
      f.tid += dt;
      if (!f.ramt && f.tid >= 0.45) {
        f.ramt = true;
        f.vx = -f.vx * 0.3; f.vy = -150;
        this._flaskeRammer(f, spil);
      }
    }
    this.kastFlasker = this.kastFlasker.filter((f) => f.y < spil.H + 40);

    // Vanddråber: når de rammer stenene, hvæser det og damper
    for (const d of this.draaber) {
      d.vy += 900 * dt;
      d.x += d.vx * dt;
      d.y += d.vy * dt;
      if (d.vy > 0 && d.y >= d.rammer) {
        d.vaek = true;
        if (!this._hvaesBillede || b - this._hvaesBillede > 4) {
          this._hvaesBillede = b;
          lyd.hvaes();
          this.kast++;
          if (this.kast === 1 && !this.paaskeaeg) this._hedt(spil);
          this.varme = Math.min(VARME_START, this.varme + 0.1);
          this.damp = Math.min(1, this.damp + 0.35);
          for (let i = 0; i < 6; i++) {
            this.skyer.push({ x: lay.sten.x + (Math.random() - 0.5) * 50, y: lay.sten.y - 10,
              s: 0.4 + Math.random() * 0.3, vy: -30 - Math.random() * 40, vx: -10 - Math.random() * 30,
              t: 0, liv: 40 + Math.floor(Math.random() * 20), form: i % 3 });
          }
        }
      }
    }
    this.draaber = this.draaber.filter((d) => !d.vaek);

    // Damp der stiger op og breder sig
    if (this.damp > 0.2 && this.fase !== "koel" && b % 5 === 0) {
      this.skyer.push({ x: lay.sten.x + (Math.random() - 0.5) * 40, y: lay.sten.y - 10, s: 0.4,
        vy: -35, vx: -15 - Math.random() * 25, t: 0, liv: 50, form: b % 3 });
    }
    for (const s of this.skyer) {
      s.t++;
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.s += 0.025;
    }
    this.skyer = this.skyer.filter((s) => s.t < s.liv);

    for (const p of this.stumper) {
      p.vy += 700 * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.rot += p.vr * dt;
    }
    this.stumper = this.stumper.filter((p) => p.y < spil.H + 80);
    for (const p of this.brag) p.t--;
    this.brag = this.brag.filter((p) => p.t > 0);
    for (const p of this.skum) { p.vy += 500 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.t--; }
    this.skum = this.skum.filter((p) => p.t > 0);

    // Hovederne følger varmen: røde og store, og de "pumper" når det er slemt
    this.drenge.forEach((o, i) => {
      const v = this.varme;
      o.roedme = Math.min(1, v * 1.15);
      const puls = v > 0.45 ? ((b + i) % 2 ? 1 : -1) * 0.04 * v : 0;
      o.hovedSkala = 1 + 0.85 * Math.pow(v, 1.4) + puls;
    });
  }

  tegn(ctx, spil) {
    const lay = this.lay;
    const S = this.sauna;
    S.tegn(ctx, spil, lay, "bag");
    this._tegnTermometer(ctx, spil);
    for (const o of this.drenge.slice(0, 3)) o.tegn(ctx, spil);
    S.tegn(ctx, spil, lay, "oevre");
    for (const o of this.drenge.slice(3)) o.tegn(ctx, spil);
    S.tegn(ctx, spil, lay, "nedre");
    this._tegnOvn(ctx, spil);
    for (const p of this.stumper) this._tegnStump(ctx, p);
    this._tegnSved(ctx, spil);
    if (this.dame.x > -55 && this.dame.x < spil.B + 55) this.dame.tegn(ctx, spil);

    // Flasker der kastes efter damen
    for (const f of this.kastFlasker) {
      ctx.save();
      ctx.translate(f.x, f.y);
      ctx.rotate(f.rot);
      spil.skygge(ctx, 1.5, 2);
      tegnStykke(ctx, this.lilleFlaske);
      ctx.restore();
    }

    // Vanddråber
    ctx.fillStyle = "#7fb2d6";
    for (const d of this.draaber) { ctx.beginPath(); ctx.ellipse(d.x, d.y, 3, 4.5, 0, 0, Math.PI * 2); ctx.fill(); }

    // Damp
    for (const s of this.skyer) {
      const a = Math.min(1, s.t / 4) * (1 - s.t / s.liv);
      ctx.save();
      ctx.globalAlpha = a * (s.graa ? 0.8 : 0.7);
      if (s.graa) ctx.filter = "grayscale(1) brightness(.6)";
      ctx.translate(s.x + hash(spil.billede, s.x | 0) * 1.5, s.y);
      ctx.scale(s.s, s.s);
      tegnStykke(ctx, this.skyformer[s.form % 3]);
      ctx.restore();
    }

    // Hedebølge over hele rummet
    if (this.varme > 0 || this.damp > 0) {
      ctx.fillStyle = `rgba(255,90,40,${0.2 * this.varme})`;
      ctx.fillRect(0, 0, spil.B, spil.H);
      ctx.fillStyle = `rgba(250,240,230,${0.22 * this.damp})`;
      ctx.fillRect(0, 0, spil.B, spil.H);
    }

    for (const p of this.brag) this._tegnBrag(ctx, spil, p);
    if (this.flaskePop >= 0) this._tegnFlaske(ctx, spil);
    for (const p of this.skum) {
      ctx.fillStyle = "#fbf6ea";
      ctx.beginPath(); ctx.arc(p.x, p.y, 4 + (p.t % 3), 0, Math.PI * 2); ctx.fill();
    }
    if (this.boble) this._tegnBoble(ctx, spil, this.boble);
  }

  _tegnOvn(ctx, spil) {
    this.sauna.tegn(ctx, spil, this.lay, "ovn");
    // Gløder i lågen: mere glød, når det er varmt
    const o = this.lay.ovn;
    const top = o.bund - o.h;
    const g = 0.35 + this.varme * 0.55 + hash(spil.billede, 3) * 0.08;
    ctx.fillStyle = `rgba(255,${Math.round(140 - 60 * this.varme)},40,${g})`;
    ctx.fillRect(o.x - o.b / 2 + 18, top + 52, o.b - 36, 18);
  }

  _tegnTermometer(ctx, spil) {
    const t = this.lay.termo;
    ctx.save();
    spil.skygge(ctx, 1.5, 2);
    ctx.fillStyle = "#f1e6cc";
    sti(ctx, klippetKant([[t.x - 11, t.top - 10], [t.x + 11, t.top - 10], [t.x + 11, t.bund + 16], [t.x - 11, t.bund + 16]], 1, 61));
    ctx.fill();
    ctx.shadowColor = "transparent";
    ctx.fillStyle = "#fff";
    ctx.fillRect(t.x - 3, t.top, 6, t.bund - t.top);
    const niv = t.bund - (t.bund - t.top) * Math.min(1, 0.15 + this.varme * 0.85);
    ctx.fillStyle = "#c7362a";
    ctx.fillRect(t.x - 3, niv, 6, t.bund - niv);
    ctx.beginPath(); ctx.arc(t.x, t.bund + 4, 6, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "rgba(40,25,15,.6)";
    ctx.lineWidth = 1;
    for (let y = t.top + 4; y < t.bund; y += 8) { ctx.beginPath(); ctx.moveTo(t.x + 4, y); ctx.lineTo(t.x + 8, y); ctx.stroke(); }
    ctx.restore();
  }

  _tegnSved(ctx, spil) {
    if (this.varme < 0.3 || this.fase === "boom") return;
    ctx.fillStyle = "#9fcbe6";
    this.drenge.forEach((o, i) => {
      if (o.udenHoved) return;
      const h = o.hovedInfo();
      const f = (spil.billede + i * 3) % 8;
      for (const side of [-1, 1]) {
        const x = h.x + side * h.b * 0.5, y = h.y - h.h * 0.1 + f * 3;
        ctx.beginPath();
        ctx.moveTo(x, y - 6);
        ctx.quadraticCurveTo(x + 4, y + 2, x, y + 3);
        ctx.quadraticCurveTo(x - 4, y + 2, x, y - 6);
        ctx.fill();
      }
    });
  }

  _tegnStump(ctx, p) {
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(p.rot);
    sti(ctx, p.poly);
    ctx.save();
    ctx.clip();
    ctx.drawImage(p.billede, -p.cx - p.b / 2, -p.cy - p.h / 2, p.b, p.h);
    ctx.restore();
    ctx.strokeStyle = "rgba(244,236,220,.9)";
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.restore();
  }

  _tegnBrag(ctx, spil, p) {
    ctx.save();
    ctx.translate(p.x, p.y);
    const k = 1 + (5 - p.t) * 0.15;
    ctx.scale(k, k);
    const takker = (r, farve, seed) => {
      const pt = [];
      for (let i = 0; i < 16; i++) {
        const a = (i / 16) * Math.PI * 2;
        pt.push([Math.cos(a) * r * (i % 2 ? 0.55 : 1), Math.sin(a) * r * (i % 2 ? 0.55 : 1)]);
      }
      ctx.fillStyle = farve;
      sti(ctx, klippetKant(pt, 2, seed));
      ctx.fill();
    };
    spil.skygge(ctx, 2, 3);
    takker(p.r, "#e9b949", 3);
    ctx.shadowColor = "transparent";
    takker(p.r * 0.6, "#e07b2e", 4);
    ctx.fillStyle = SORT;
    ctx.font = `${Math.round(p.r * (p.tekst ? 0.38 : 0.45))}px Haand, sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(p.tekst || "BANG!", 0, 2);
    ctx.restore();
  }

  _tegnFlaske(ctx, spil) {
    const f = this.lay.flaske;
    const F = this.flaske;
    // Flasken popper op nedefra i hak (stopmotion)
    const pop = [1, 0.7, 0.4, 0.15, -0.06, 0.03, 0][Math.min(6, this.flaskePop)];
    const y = f.bund + pop * 320 * f.s;
    const vip = this.wobble > 0 ? (this.wobble % 2 ? 1 : -1) * 0.1 : hash(spil.billede, 9) * 0.015;
    ctx.save();
    ctx.translate(f.x, y);
    ctx.rotate(vip);
    ctx.scale(f.s, f.s);
    spil.skygge(ctx, 3, 4);
    tegnStykke(ctx, F.tom);
    ctx.shadowColor = "transparent";
    // Øllen: fuld nederst, tom foroven
    const rest = 1 - this.antalTryk / TRYK_FOR_AT_VINDE;
    const niv = FLASKE_TOP * Math.max(0.03, rest);
    ctx.save();
    ctx.beginPath();
    ctx.rect(-60, niv, 120, -niv + 10);
    ctx.clip();
    tegnStykke(ctx, F.fuld);
    ctx.restore();
    // Skum-kant
    if (rest > 0) {
      ctx.save();
      sti(ctx, FLASKE);
      ctx.clip();
      ctx.fillStyle = "#fbf6ea";
      const sk = [];
      for (let x = -50; x <= 50; x += 6) sk.push([x, niv - 4 + ((x / 6 + spil.billede) % 2 ? -2 : 1)]);
      sk.push([50, niv + 6], [-50, niv + 6]);
      sti(ctx, sk);
      ctx.fill();
      ctx.restore();
    }
    tegnStykke(ctx, F.etiket);
    tegnStykke(ctx, F.kapsel);
    ctx.restore();

    // "TRYK!" blinker ved flasken, indtil man er i gang
    if (this.fase === "oel" && this.antalTryk < 3 && this.flaskePop >= 6 && Math.floor(spil.billede / 4) % 2 === 0) {
      ctx.save();
      ctx.translate(f.x - 92 * f.s, f.bund - 170 * f.s);
      ctx.rotate(-0.15);
      ctx.font = "34px Haand, sans-serif";
      ctx.textAlign = "center";
      ctx.lineWidth = 6;
      ctx.strokeStyle = "#f4ecdc";
      ctx.strokeText("TRYK!", 0, 0);
      ctx.fillStyle = "#b8442f";
      ctx.fillText("TRYK!", 0, 0);
      ctx.restore();
    }
  }

  _tegnBoble(ctx, spil, b) {
    ctx.save();
    ctx.font = "24px Haand, sans-serif";
    const w = ctx.measureText(b.tekst).width + 26;
    ctx.translate(Math.min(spil.B - w / 2 - 6, Math.max(w / 2 + 6, b.x)), b.y);
    ctx.rotate(hash(spil.billede >> 1, 5) * 0.03 - 0.03);
    spil.skygge(ctx, 2, 3);
    ctx.fillStyle = "#f4ecdc";
    sti(ctx, klippetKant([[-w / 2, -18], [w / 2, -18], [w / 2, 18], [8, 18], [0, 28], [-6, 18], [-w / 2, 18]], 1, 9));
    ctx.fill();
    ctx.shadowColor = "transparent";
    ctx.fillStyle = SORT;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(b.tekst, 0, 1);
    ctx.restore();
  }
}

export default {
  id: "sauna",
  nummer: 2,
  titel: "Saunagus",
  undertitel: "Det bliver varmt",
  aabner: null, // fx "2027-03-01" for at låse kapitlet op på en dato
  kraever: ["demo", "spar"], // låst indtil Prøvetur og Spar er spar er klaret
  intro: [
    { hvem: "Fortælleren", tekst: "Drengene sidder i saunaen. Dejligt lunt." },
    { hvem: "Fortælleren", tekst: "Bliver det for varmt, så tryk alt hvad du kan på øllen!" },
  ],
  outro: (spil, scene) => scene.paaskeaeg
    ? [
      { hvem: "Fortælleren", tekst: "Saunadamen fik flasker i hovedet og løb grædende ud." },
      { hvem: "Fortælleren", tekst: "Ingen gus i dag. Drengene vinder!" },
    ]
    : scene.vandt
    ? [
      { hvem: "Fortælleren", tekst: "Skål! Øllen reddede drengene." },
      { hvem: "Fortælleren", tekst: "Saunadamen kan bare komme an." },
    ]
    : [
      { hvem: "Fortælleren", tekst: "BANG! Hovederne kunne ikke tåle varmen. Kun Jewi klarede den." },
      { hvem: "Fortælleren", tekst: "Tryk hurtigere på øllen næste gang." },
    ],
  lavScene: (spil) => new SaunaScene(spil),
};
