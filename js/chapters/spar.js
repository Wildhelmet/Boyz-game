// Kapitel: "Spar er spar" – et kortspil.
// Man har de 7 højeste spar og skal melde, hvor mange stik man tager.
// Hver figur har sine egne 3 knapper (se js/karakterer.js).
// Alle knapper taber, undtagen dem med `vinder: true`.

import { OpgaveScene } from "../opgave.js";
import { el } from "../engine.js";
import { Kulisse } from "../kulisse.js";
import { Dukke } from "../puppet.js";
import { Overkrop } from "../overkrop.js";
import * as lyd from "../lyd.js";
import { papStykke, tegnStykke, trapezPunkter, hash, lavLaerred, klippetKant, sti, papirTekstur, rng } from "../paper.js";

const SPAR = ["A", "K", "D", "B", "10", "9", "8"]; // De 7 højeste spar, es højest
const KORT_B = 46, KORT_H = 66;
const ROED = "#b8442f", SORT = "#2b231f";

// ---------- Kulisse: et kortbord af pap ----------

class Bord {
  constructor() { this.lag = null; this._noegle = ""; }

  // del = "vaeg" (bagved de andre spillere) eller "bord" (foran dem)
  tegn(ctx, spil, lay, del) {
    const noegle = `${spil.B}x${spil.H}x${spil.dpr}`;
    if (noegle !== this._noegle) {
      this._noegle = noegle;
      this.lag = { vaeg: this._byg(spil, lay, 5, "vaeg"), bord: this._byg(spil, lay, 5, "bord") };
    }
    ctx.drawImage(this.lag[del], 0, 0, spil.B, spil.H);
  }

  _byg(spil, lay, seed, del) {
    const { B, H } = spil;
    const res = spil.skala * spil.dpr;
    const c = lavLaerred(B * res, H * res);
    const ctx = c.getContext("2d");
    ctx.scale(res, res);
    if (del === "bord") return this._bygBord(ctx, spil, lay, seed, res, c);
    // Væg
    ctx.fillStyle = "#4a3a30";
    ctx.fillRect(0, 0, B, H);
    papirTekstur(ctx, B, H, seed, 1.6);
    // Lampe-lys
    const g = ctx.createRadialGradient(B / 2, lay.stikY, 20, B / 2, lay.stikY, H * 0.6);
    g.addColorStop(0, "rgba(255,220,150,.25)");
    g.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, B, H);
    return c;
  }

  _bygBord(ctx, spil, lay, seed, res, c) {
    const { B, H } = spil;
    // Bordkant (træ) og filt
    const top = lay.bordTop, bund = H + 20;
    const kant = klippetKant([[-10, top], [B + 10, top], [B + 10, bund], [-10, bund]], 2.5, seed);
    ctx.shadowColor = "rgba(20,10,5,.4)";
    ctx.shadowOffsetY = 4 * res;
    sti(ctx, kant);
    ctx.fillStyle = "#6b4a2e";
    ctx.fill();
    ctx.shadowColor = "transparent";
    const filt = klippetKant([[8, top + 12], [B - 8, top + 12], [B - 8, bund], [8, bund]], 2.5, seed + 1);
    sti(ctx, filt);
    ctx.fillStyle = "#3f6b4a";
    ctx.fill();
    ctx.save();
    ctx.clip();
    papirTekstur(ctx, B, H, seed + 2, 1.8);
    ctx.restore();
    return c;
  }
}

// ---------- Kulør-tegn ----------

function hjerte(ctx, x, y, s) {
  ctx.beginPath();
  ctx.moveTo(x, y + s * 0.9);
  ctx.bezierCurveTo(x - s * 1.4, y, x - s * 0.7, y - s * 1.1, x, y - s * 0.35);
  ctx.bezierCurveTo(x + s * 0.7, y - s * 1.1, x + s * 1.4, y, x, y + s * 0.9);
  ctx.fill();
}
function spar(ctx, x, y, s) {
  ctx.beginPath();
  ctx.moveTo(x, y - s);
  ctx.bezierCurveTo(x + s * 1.4, y - s * 0.1, x + s * 0.7, y + s * 1.0, x, y + s * 0.3);
  ctx.bezierCurveTo(x - s * 0.7, y + s * 1.0, x - s * 1.4, y - s * 0.1, x, y - s);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(x, y + s * 0.2);
  ctx.lineTo(x + s * 0.4, y + s * 1.05);
  ctx.lineTo(x - s * 0.4, y + s * 1.05);
  ctx.fill();
}
function ruder(ctx, x, y, s) {
  ctx.beginPath();
  ctx.moveTo(x, y - s); ctx.lineTo(x + s * 0.75, y); ctx.lineTo(x, y + s); ctx.lineTo(x - s * 0.75, y);
  ctx.fill();
}
function kloer(ctx, x, y, s) {
  const r = s * 0.45;
  for (const [dx, dy] of [[0, -0.5], [-0.5, 0.2], [0.5, 0.2]]) {
    ctx.beginPath(); ctx.arc(x + dx * s, y + dy * s, r, 0, Math.PI * 2); ctx.fill();
  }
  ctx.beginPath();
  ctx.moveTo(x, y); ctx.lineTo(x + s * 0.35, y + s * 1.05); ctx.lineTo(x - s * 0.35, y + s * 1.05);
  ctx.fill();
}
const KULOER = { spar: [spar, SORT], hjerter: [hjerte, ROED], ruder: [ruder, ROED], kloer: [kloer, SORT] };

function lavKort(vaerdi, kuloer, seed) {
  const form = trapezPunkter(KORT_B, KORT_B, KORT_H, 5).map(([x, y]) => [x, y - KORT_H / 2]);
  const [tegn, farve] = KULOER[kuloer];
  return papStykke(form, {
    farve: "#f4ecdc", seed, ru: 0.5,
    efter: (ctx) => {
      ctx.fillStyle = farve;
      ctx.font = "17px Haand, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "top";
      ctx.fillText(vaerdi, -KORT_B / 2 + 9, -KORT_H / 2 + 3);
      tegn(ctx, -KORT_B / 2 + 9, -KORT_H / 2 + 26, 4);
      tegn(ctx, 3, 6, 11);
    },
  });
}

// ---------- Scenen ----------

class SparScene extends OpgaveScene {
  constructor(spil) {
    super();
    this.bord = new Bord();
    this.mig = spil.karakter;
    this.andre = (spil.karakterer || []).filter((k) => k.id !== this.mig.id).slice(0, 4);
    // Først går man hen til bordet ("gaa"), så spilles der kort ("kort")
    this.fase = "gaa";
    this.kulisse = new Kulisse(undefined, 3, 2); // to skærme bred
    this.dukke = new Dukke(spil.hoved, { farver: spil.farver, tshirt: this.mig.tshirt });
    this.kamX = 0;
    this.folk = this.andre.map((k, i) => {
      const o = new Overkrop(k, { seed: i + 3 });
      o.tilfaeldig = true; // fægter med armene
      return o;
    });
    this.jeg = new Overkrop(this.mig, { seed: 9, fagt: "hold" });
    this.boble = null;          // {tekst, x, y, tid}
    this.haand = SPAR.map((v, i) => ({ v, i, ude: false }));
    this.flyvere = [];          // kort i luften
    this.paaBordet = [];        // kort i stikket
    this.stik = 0;
    this.koe = [];              // tidslinje: [{vent, goer}]
    this.naeve = null;
    this.vandt = false;
    this.meldt = null;
    if (document.fonts) document.fonts.load("20px Haand").then(() => this._bygKort());
    this._bygKort();
  }

  _bygKort() {
    this.kortBilleder = SPAR.map((v, i) => lavKort(v, "spar", 10 + i));
    const r = rng(42);
    const bunke = [];
    for (const k of ["hjerter", "ruder", "kloer"]) for (const v of ["2", "3", "4", "5", "6", "7"]) bunke.push([v, k]);
    // De andre kaster små kort fra andre kulører (de har ingen spar)
    for (let i = bunke.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [bunke[i], bunke[j]] = [bunke[j], bunke[i]]; }
    // Bagsiden af et kort (til bunken med vundne stik)
    const form = trapezPunkter(KORT_B, KORT_B, KORT_H, 5).map(([x, y]) => [x, y - KORT_H / 2]);
    this.bagside = papStykke(form, { farve: "#f4ecdc", seed: 99, efter: (ctx) => {
      ctx.fillStyle = ROED;
      ctx.fillRect(-KORT_B / 2 + 5, -KORT_H / 2 + 5, KORT_B - 10, KORT_H - 10);
      ctx.strokeStyle = "rgba(244,236,220,.6)";
      ctx.lineWidth = 1.5;
      for (let d = -KORT_H; d < KORT_H; d += 7) {
        ctx.beginPath(); ctx.moveTo(-KORT_B / 2, d); ctx.lineTo(KORT_B / 2, d + KORT_B); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(-KORT_B / 2, d + KORT_B); ctx.lineTo(KORT_B / 2, d); ctx.stroke();
      }
    } });
    this.smaaKort = bunke.slice(0, 28).map(([v, k], i) => lavKort(v, k, 60 + i));
  }

  tilpas(spil) {
    const { B, H } = spil;
    const n = this.andre.length;
    const bordTop = H * 0.33;
    this.lay = {
      bordTop,
      andreSkala: 0.95,
      andre: this.andre.map((_, i) => ({ x: B * ((i + 0.5) / n), y: bordTop + 12 })), // livet
      stikY: H * 0.5,
      mig: { x: B * 0.5, y: H * 0.865 },
      migSkala: 1.25,
      vifte: { x: B * 0.5, y: H * 0.885 },
      tekstY: H * 0.965,
      bunke: { x: B - 40, y: H * 0.62 },
    };
    // Udenfor: bordet står ca. én skærm til højre
    const g = this.kulisse.gulv(spil);
    this.ude = { bordX: B * 1.55, bordY: g.top + 30 };
    if (!this._placeret) {
      this._placeret = true;
      this.dukke.x = B * 0.25;
      this.dukke.y = (g.top + g.bund) / 2;
    }
  }

  // Hovedets midte for en overkrop (til næven og taleboblen)
  _hovedSted(i) {
    const p = this.lay.andre[i];
    return { x: p.x, y: p.y - 78 * this.lay.andreSkala };
  }

  begynd(spil) {
    super.begynd(spil);
    this.visHud(spil, "Gå hen til bordet →");
  }

  tryk(x, y, spil) {
    // Påskeæg: tryk på kortene på hånden, mens man skal melde
    if (this.aktiv && this.fase === "kort" && this.meldPanel && this.meldPanel.isConnected && !this.meldt && !this._vendt) {
      const v = this.lay.vifte;
      if (Math.abs(x - v.x) < 150 && y > v.y - 75 && y < v.y + 60) this._vendPapir(spil);
      return;
    }
    if (!this.aktiv || this.fase !== "gaa") return;
    const g = this.kulisse.gulv(spil);
    const tx = Math.min(spil.B * 2 - 20, Math.max(20, x + this.kamX));
    this.dukke.gaaTil(tx, Math.min(g.bund, Math.max(g.top, y)));
  }

  // Man er nået hen til bordet: skift til kortbordet
  async _vedBordet(spil) {
    this.fase = "kort";
    this.visHud(spil, "Meld!");
    await spil.fortael(["Du har de 7 bedste spar.", "Hvor mange stik tager du?"]);
    if (spil.scene !== this) return;
    const knapper = this.mig.knapper.map((k) => el("button", {
      class: "knap meld-knap", onclick: () => this._meld(spil, k),
    }, k.tekst));
    this.meldPanel = el("div", { class: "meld papir" },
      el("p", {}, "Hvor mange stik?"), ...knapper);
    spil.ui.append(this.meldPanel);
  }

  // Påskeæg: papiret med meldingerne vendes, og på bagsiden kan man gå all in
  _vendPapir(spil) {
    this._vendt = true;
    lyd.kort(0.7);
    const p = this.meldPanel;
    p.classList.add("vend");
    setTimeout(() => {
      p.replaceChildren(
        el("p", {}, "Psst… bagsiden!"),
        el("button", {
          class: "knap roed meld-knap",
          onclick: () => this._meld(spil, { tekst: "All in", royal: true, vinder: true }),
        }, "All in på royal straight flush"));
    }, 250);
  }

  // Royal straight flush i spar: A K D B 10 lægges frem midt på bordet
  _royal(spil) {
    const L = this.lay;
    [0, 1, 2, 3, 4].forEach((s, n) => {
      this.koe.push({ vent: n ? 2 : 1, goer: () => {
        this.haand[s].ude = true;
        lyd.kort();
        this._flyv(this.kortBilleder[s], this._vifteSted(s), { x: spil.B / 2 + (n - 2) * 52, y: L.stikY, r: (n - 2) * 0.05 }, 2);
      } });
    });
    this.koe.push({ vent: 4, goer: () => {
      this.boble = { tekst: "ROYAL STRAIGHT FLUSH!", x: spil.B / 2, y: L.stikY - 70, tid: 30 };
      this.folk.forEach((o, i) => {
        o.tilfaeldig = false;
        o.hoved = this.andre[i].hoveder.taber;
        o.saetFagt("hovedet", spil);
      });
    } });
    this.koe.push({ vent: 26, goer: () => this._slut(spil, true) });
  }

  _meld(spil, knap) {
    if (this.meldt) return;
    this.meldt = knap;
    this.meldPanel.remove();
    this.visHud(spil, knap.royal ? "All in!" : knap.vinder ? "Lammer!" : "Stik: 0");
    if (knap.royal) this._royal(spil);
    else if (knap.vinder) this._lammer(spil, knap);
    else this._spilRunden(spil);
  }

  // Alle 7 stik spilles. Med de 7 højeste spar tager man dem alle.
  _spilRunden(spil) {
    const L = this.lay;
    let lille = 0;
    for (let s = 0; s < 7; s++) {
      this.koe.push({ vent: s ? 2 : 1, goer: () => {
        const k = this.haand[s];
        k.ude = true;
        lyd.kort();
        this._flyv(this.kortBilleder[s], this._vifteSted(s), { x: L.mig.x, y: L.stikY + 62, r: hash(s, 3) * 0.2 }, 2);
      } });
      // De andre lægger deres kort på samme tid (hurtigere runde)
      this.koe.push({ vent: 1, goer: () => lyd.flereKort(this.andre.length) || this.andre.forEach((_, i) => {
          const fra = L.andre[i];
          const vinkel = (i / Math.max(1, this.andre.length - 1) - 0.5) * 2;
          const til = { x: spil.B / 2 + vinkel * 70, y: L.stikY - 24 + Math.abs(vinkel) * 14, r: vinkel * 0.35 + hash(s, i) * 0.15 };
          this._flyv(this.smaaKort[lille++ % this.smaaKort.length], { ...fra, r: 0 }, til, 2);
      }) });
      this.koe.push({ vent: 3, goer: () => {
        // Stikket samles ind til spilleren
        for (const p of this.paaBordet) this._flyv(this.bagside, p, { x: L.bunke.x + hash(s, 1) * 3, y: L.bunke.y - this.stik * 2, r: 0.1 }, 2, true);
        this.paaBordet = [];
        lyd.saml();
        this.stik++;
        this.visHud(spil, `Stik: ${this.stik}`);
      } });
    }
    this.koe.push({ vent: 5, goer: () => this._slut(spil, false) });
  }

  // Den hemmelige vinder: giv Dullan en lammer
  _lammer(spil, knap) {
    let i = this.andre.findIndex((k) => k.id === knap.lammer);
    if (i < 0) i = 0;
    const offer = this.andre[i];
    const maal = this._hovedSted(i);
    this.lammerOffer = i;
    this.naeve = { fra: { x: this.lay.mig.x, y: this.lay.mig.y - 90 }, til: { x: maal.x, y: maal.y + 10 }, t: 0, n: 5 };
    this.koe.push({ vent: 6, goer: () => {
      this.naeve = null;
      const o = this.folk[i];
      o.hoved = offer.hoveder.taber;
      o.tilfaeldig = false;
      o.saetFagt("hovedet", spil);
      lyd.lammer();
      setTimeout(() => lyd.snak(offer.stemme || 200, 3), 350);
      this.boble = { tekst: "AV!", x: maal.x, y: maal.y + 50, tid: 24 };
    } });
    this.koe.push({ vent: 24, goer: () => {
      this.boble = { tekst: `${offer.navn} er ude!`, x: spil.B / 2, y: this.lay.stikY, tid: 30 };
    } });
    this.koe.push({ vent: 26, goer: () => this._slut(spil, true) });
  }

  _flyv(billede, fra, til, n, ind = false) {
    this.flyvere.push({ billede, fra, til, t: 0, n, ind });
  }

  _vifteSted(i) {
    const v = this.lay.vifte;
    const a = (i - 3) * 0.14;
    return { x: v.x + Math.sin(a) * 120, y: v.y - Math.cos(a) * 120 + 120, r: a };
  }

  _slut(spil, vandt) {
    this.vandt = vandt;
    if (vandt) lyd.vandt();
    else {
      lyd.tabte();
      // De andre griner af en
      this.andre.slice(0, 2).forEach((k, i) => setTimeout(() => lyd.grin(k.stemme || 220), 1400 + i * 350));
    }
    this.jeg.hoved = vandt ? this.mig.hoveder.vinder : this.mig.hoveder.taber;
    this.jeg.saetFagt(vandt ? "jubel" : "hovedet", spil);
    this.folk.forEach((o, i) => {
      if (i === this.lammerOffer || this.meldt.royal) return;
      o.tilfaeldig = false;
      if (!vandt) o.hoved = this.andre[i].hoveder.vinder;
      o.saetFagt(vandt ? "skuldre" : "jubel", spil);
    });
    this.boble = null;
    const t = this.meldt.tekst;
    const tal = Number(t);
    let grund;
    if (vandt && this.meldt.royal) grund = "Royal straight flush!";
    else if (vandt) grund = "Dullan fik en lammer!";
    else if (!Number.isFinite(tal) || t.trim() === "") grund = `${t} er ikke et tal.`;
    else if (tal > 7) grund = "Du har kun 7 kort.";
    else if (tal < 0) grund = "Du tog 7 stik.";
    else grund = "Du tog 7 stik.";
    this.grund = grund;
    spil.ui.append(el("div", { class: "meld papir resultat" },
      el("h2", { class: vandt ? "vandt" : "tabte" }, vandt ? "Du vandt!" : "Du tabte!"),
      el("p", {}, grund),
      el("p", { class: "spar-er-spar" }, "Spar er spar."),
      el("button", { class: "knap roed", onclick: (e) => { e.currentTarget.parentElement.remove(); this.klaret(); } }, "Videre")));
  }

  opdater(dt, spil) {
    for (const o of this.folk) o.opdater(spil);
    if (this.fase === "gaa") {
      const d = this.dukke;
      const g = this.kulisse.gulv(spil);
      d.opdater(dt, spil);
      d.skala = 0.9 + ((d.y - g.top) / (g.bund - g.top)) * 0.3;
      this.kamX = Math.min(spil.B, Math.max(0, d.x - spil.B * 0.4));
      if (this.aktiv && d.x >= this.ude.bordX - 100) {
        d.maal = null;
        d.spil("staa");
        this._vedBordet(spil);
      }
      return;
    }
    if (this.koe.length) {
      const f = this.koe[0];
      if (--f.vent <= 0) { this.koe.shift(); f.goer(); }
    }
    for (const fl of this.flyvere) fl.t++;
    for (const fl of this.flyvere.filter((f) => f.t >= f.n)) {
      if (!fl.ind) this.paaBordet.push({ billede: fl.billede, ...fl.til });
    }
    this.flyvere = this.flyvere.filter((f) => f.t < f.n);
    if (this.naeve) this.naeve.t++;
    if (this.boble && --this.boble.tid <= 0) this.boble = null;
  }

  // ---------- Tegning ----------

  // Udenfor: gå hen til bordet, hvor de andre sidder
  _tegnUde(ctx, spil) {
    const { bordX, bordY } = this.ude;
    ctx.save();
    ctx.translate(-this.kamX, 0);
    this.kulisse.tegn(ctx, spil);
    if (!this._udeBord) {
      this._udeBord = {
        plade: papStykke(trapezPunkter(190, 190, 10, 3), { farve: "#8a6440", seed: 31 }),
        dug: papStykke([[-92, 0], [92, 0], [86, 34], [-86, 34]], { farve: "#3f6b4a", seed: 32 }),
        ben: papStykke(trapezPunkter(8, 7, 30, 2), { farve: "#6b4a2e", seed: 33 }),
        skilt: papStykke(trapezPunkter(84, 84, 26, 3), { farve: "#e9dcc3", seed: 34, efter: (c) => {
          c.fillStyle = "#b8442f"; c.font = "18px Haand, sans-serif"; c.textAlign = "center"; c.textBaseline = "middle";
          c.fillText("KORTSPIL", 0, 14);
        } }),
        pind: papStykke(trapezPunkter(5, 5, 44, 1), { farve: "#7a6347", seed: 35 }),
      };
    }
    const u = this._udeBord;
    const tegnBord = () => {
      // Skilt
      tegnStykke(ctx, u.pind, bordX - 140, bordY - 44);
      ctx.save();
      ctx.translate(bordX - 140, bordY - 64);
      ctx.rotate(-0.06);
      spil.skygge(ctx, 2, 3);
      tegnStykke(ctx, u.skilt);
      ctx.restore();
      // De andre sidder bag bordet (kun overkroppen ses)
      this.folk.forEach((o, i) => {
        o.x = bordX + (i - 1.5) * 44;
        o.y = bordY - 30;
        o.skala = 0.5;
        o.tegn(ctx, spil);
      });
      ctx.save();
      spil.skygge(ctx, 2, 3);
      for (const dx of [-80, 80]) tegnStykke(ctx, u.ben, bordX + dx, bordY - 30);
      tegnStykke(ctx, u.plade, bordX, bordY - 36);
      tegnStykke(ctx, u.dug, bordX, bordY - 30);
      ctx.restore();
    };
    const ting = [
      { y: bordY, tegn: tegnBord },
      { y: this.dukke.y, tegn: () => this.dukke.tegn(ctx, spil) },
    ].sort((a, b) => a.y - b.y);
    for (const t of ting) t.tegn();
    ctx.restore();
  }

  tegn(ctx, spil) {
    if (this.fase === "gaa") return this._tegnUde(ctx, spil);
    const L = this.lay;
    const b = spil.billede;
    this.bord.tegn(ctx, spil, L, "vaeg");

    // De andre spillere sidder bag bordet og fægter med armene
    this.folk.forEach((o, i) => {
      const p = L.andre[i];
      o.x = p.x; o.y = p.y; o.skala = L.andreSkala;
      o.tegn(ctx, spil);
    });
    this.bord.tegn(ctx, spil, L, "bord");
    this.andre.forEach((k, i) => this._navn(ctx, k.navn, L.andre[i].x, L.bordTop + 24));

    // Stikket på bordet og vundne stik
    for (const k of this.paaBordet) this._kort(ctx, spil, k.billede, k.x, k.y, k.r);
    if (this.stik) {
      for (let s = 0; s < this.stik; s++) this._kort(ctx, spil, this.bagside, L.bunke.x, L.bunke.y - s * 2, 0.1, true);
      this._navn(ctx, `${this.stik} stik`, L.bunke.x, L.bunke.y + 48);
    }

    // Mig, med kortene foran
    this.jeg.x = L.mig.x; this.jeg.y = L.mig.y; this.jeg.skala = L.migSkala;
    this.jeg.tegn(ctx, spil);
    this.haand.forEach((k, i) => {
      if (k.ude) return;
      const p = this._vifteSted(i);
      this._kort(ctx, spil, this.kortBilleder[i], p.x, p.y, p.r + hash(b >> 1, i) * 0.012);
    });

    // Kort i luften (stopmotion: hopper i få trin)
    for (const f of this.flyvere) {
      const t = f.t / f.n;
      this._kort(ctx, spil, f.billede, f.fra.x + (f.til.x - f.fra.x) * t, f.fra.y + (f.til.y - f.fra.y) * t - Math.sin(t * Math.PI) * 20, f.fra.r + (f.til.r - f.fra.r) * t + t * 0.6);
    }

    if (this.naeve) this._tegnNaeve(ctx, spil);
    if (this.boble) this._tegnBoble(ctx, spil, this.boble);

    // "spar er spar"
    ctx.save();
    ctx.font = "38px Haand, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.translate(spil.B / 2 + hash(b >> 1, 99) * 0.6, L.tekstY);
    ctx.rotate(-0.04);
    ctx.fillStyle = "rgba(0,0,0,.4)";
    ctx.fillText("spar er spar", 4, 4);
    ctx.fillStyle = ROED;
    ctx.fillText("spar er spar", 2, 2);
    ctx.fillStyle = "#e9dcc3";
    ctx.fillText("spar er spar", 0, 0);
    ctx.restore();
  }

  _hoved(ctx, spil, billede, x, y, bredde, vinkel, id) {
    const h = bredde * (billede.height / billede.width);
    ctx.save();
    ctx.translate(x + hash(spil.billede, id) * 0.5, y);
    ctx.rotate(vinkel);
    spil.skygge(ctx, 2, 3);
    ctx.drawImage(billede, -bredde / 2, -h / 2, bredde, h);
    ctx.restore();
  }

  _kort(ctx, spil, billede, x, y, r = 0, flad = false) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(r);
    spil.skygge(ctx, flad ? 1 : 2, flad ? 1 : 3);
    tegnStykke(ctx, billede);
    ctx.restore();
  }

  _navn(ctx, tekst, x, y) {
    ctx.save();
    ctx.font = "19px Haand, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = "rgba(233,220,195,.85)";
    ctx.fillText(tekst, x, y);
    ctx.restore();
  }

  _tegnNaeve(ctx, spil) {
    const n = this.naeve;
    const t = Math.min(1, n.t / n.n);
    if (!this._naeveForm) {
      this._naeveForm = papStykke([[-14, -10], [10, -14], [18, -4], [18, 10], [6, 16], [-14, 12]], { farve: this.mig.farver.hud, seed: 77 });
      this._aermeForm = papStykke(trapezPunkter(16, 16, 60, 3).map(([x, y]) => [x, y - 60]), { farve: this.mig.farver.jakke, seed: 78 });
    }
    const x = n.fra.x + (n.til.x - n.fra.x) * t, y = n.fra.y + (n.til.y - n.fra.y) * t;
    const a = Math.atan2(n.til.y - n.fra.y, n.til.x - n.fra.x) + Math.PI / 2;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(a);
    spil.skygge(ctx, 2, 3);
    ctx.save();
    ctx.translate(0, 70);
    tegnStykke(ctx, this._aermeForm);
    ctx.restore();
    ctx.scale(1.6, 1.6);
    tegnStykke(ctx, this._naeveForm);
    ctx.restore();
  }

  _tegnBoble(ctx, spil, b) {
    ctx.save();
    ctx.font = "28px Haand, sans-serif";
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

  skjulHud(spil) {
    super.skjulHud(spil);
    if (this.meldPanel) this.meldPanel.remove();
  }
}

export default {
  id: "spar",
  nummer: 1,
  titel: "Spar er spar",
  undertitel: "Et spil kort",
  aabner: null, // fx "2027-02-01" for at låse kapitlet op på en dato
  kraever: "demo", // låst indtil Prøvetur er klaret
  intro: (spil) => [
    { hvem: "Fortælleren", tekst: "Drengene spiller kort." },
    { hvem: "Fortælleren", tekst: "Tryk for at gå hen til bordet." },
  ],
  outro: (spil, scene) => scene.vandt
    ? [
      { hvem: "Fortælleren", tekst: "Snyd? Måske. Men du vandt!" },
      { hvem: "Fortælleren", tekst: "Spar er spar." },
    ]
    : [
      { hvem: "Fortælleren", tekst: "Øv! Spar er spar." },
      { hvem: "Fortælleren", tekst: "Prøv en anden figur." },
    ],
  lavScene: (spil) => new SparScene(spil),
};
