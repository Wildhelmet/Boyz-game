// Start: hent hovedet (eller tag en selfie) og vis menuen.

import { Spil, el } from "./engine.js";
import { SelfieScene, hentGemtHoved } from "./selfie.js";
import { KAPITLER, koerKapitel, klaredeKapitler, erLaast } from "./kapitler.js";
import { Kulisse } from "./kulisse.js";
import { Dukke } from "./puppet.js";

const spil = new Spil(document.getElementById("game"), document.getElementById("ui"));

// ---------- Menuen ----------

class MenuScene {
  constructor() {
    this.kulisse = new Kulisse();
    this.dukke = new Dukke(spil.hoved);
    this.dukke.spil("vink");
  }

  start() {
    spil.rydUI();
    const klaret = klaredeKapitler();
    const liste = el("div", { class: "kapitler" });
    for (const k of KAPITLER) {
      const laast = erLaast(k);
      const dato = laast ? `Åbner ${new Date(k.aabner + "T00:00:00").toLocaleDateString("da-DK", { day: "numeric", month: "long" })}` : k.undertitel;
      liste.append(el("button", {
        class: "kapitel papir" + (laast ? " laast" : ""),
        onclick: () => { if (!laast) koerKapitel(spil, k); },
      },
        el("span", { class: "nr" }, String(k.nummer)),
        el("span", { class: "info" }, k.titel, el("small", {}, dato)),
        klaret.includes(k.id) ? el("span", { class: "flueben" }, "✔") : null));
    }
    spil.ui.append(el("div", { class: "skaerm", style: "justify-content:flex-start;padding-top:calc(28px + env(safe-area-inset-top))" },
      el("h1", { class: "titel" }, "Boyz tur", el("br"), "2027"),
      liste,
      el("button", { class: "knap lille", onclick: () => tagSelfie() }, "Tag et nyt billede")));
  }

  tilpas() {
    this.dukke.x = spil.B * 0.5;
    this.dukke.y = spil.H * 0.93;
    this.dukke.skala = Math.min(1.5, spil.H / 520);
  }

  tryk(x, y) {
    // Tryk på figuren = den jubler
    if (Math.abs(x - this.dukke.x) < 50 && y > this.dukke.y - 160 * this.dukke.skala) {
      this.dukke.spil("jubel");
      this.jubel = 12;
    }
  }

  opdater(dt) {
    this.dukke.opdater(dt, spil);
    if (this.jubel && --this.jubel === 0) this.dukke.spil("vink");
  }

  tegn(ctx) {
    this.kulisse.tegn(ctx, spil);
    this.dukke.tegn(ctx, spil);
  }
}

spil.tilMenu = () => spil.skiftScene(new MenuScene());

function tagSelfie() {
  spil.skiftScene(new SelfieScene((hoved) => {
    if (hoved) spil.hoved = hoved;
    spil.tilMenu();
  }));
}

// ---------- Start ----------

(async () => {
  spil.hoved = await hentGemtHoved();
  if (spil.hoved) spil.tilMenu();
  else tagSelfie();
})();
