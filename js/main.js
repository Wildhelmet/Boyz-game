// Start: vælg figur (eller brug den sidst valgte) og vis menuen.
// Selfien (js/selfie.js) er sat på pause; den kan kobles på igen senere.

import { Spil, el } from "./engine.js";
import { KaraktervalgScene } from "./karaktervalg.js";
import { hentKarakterer, gemtKarakterId } from "./hoveder.js";
import { KAPITLER, koerKapitel, klaredeKapitler, laasGrund } from "./kapitler.js";
import { Kulisse } from "./kulisse.js";
import { Dukke } from "./puppet.js";
import * as lyd from "./lyd.js";

const spil = new Spil(document.getElementById("game"), document.getElementById("ui"));

// Klik-lyd på alle knapper
document.getElementById("ui").addEventListener("pointerdown", (e) => {
  if (e.target.closest("button")) lyd.klik();
});

// Lyd til/fra-knap (huskes på telefonen)
const lydKnap = document.getElementById("lydknap");
const visLydKnap = () => { lydKnap.textContent = lyd.erSlukket() ? "🔇" : "🔊"; };
lydKnap.addEventListener("click", () => { lyd.slaaLyd(lyd.erSlukket()); visLydKnap(); });
visLydKnap();

// ---------- Menuen ----------

class MenuScene {
  constructor() {
    this.kulisse = new Kulisse();
    this.dukke = new Dukke(spil.hoved, { farver: spil.farver, tshirt: spil.karakter && spil.karakter.tshirt });
    this.dukke.spil("vink");
  }

  start() {
    spil.rydUI();
    const klaret = klaredeKapitler();
    const liste = el("div", { class: "kapitler" });
    for (const k of KAPITLER) {
      const grund = laasGrund(k);
      const laast = !!grund;
      const forrige = grund && grund.type === "kraever" ? grund.kapitel : null;
      const dato = !grund ? k.undertitel
        : forrige ? `Klar bane ${forrige.nummer} først`
        : `Åbner ${new Date(k.aabner + "T00:00:00").toLocaleDateString("da-DK", { day: "numeric", month: "long" })}`;
      liste.append(el("button", {
        class: "kapitel papir" + (laast ? " laast" : ""),
        onclick: () => {
          if (!laast) return koerKapitel(spil, k);
          spil.fortael([forrige
            ? `Du skal spille bane ${forrige.nummer}, ${forrige.titel}, først.`
            : `Den her bane er ikke åben endnu. ${dato}.`]);
        },
      },
        el("span", { class: "nr" }, String(k.nummer)),
        el("span", { class: "info" }, k.titel, el("small", {}, dato)),
        klaret.includes(k.id) ? el("span", { class: "flueben" }, "✔") : null));
    }
    spil.ui.append(el("div", { class: "skaerm", style: "justify-content:flex-start;padding-top:calc(28px + env(safe-area-inset-top))" },
      el("h1", { class: "titel" }, "Boyz tur", el("br"), "2027"),
      liste,
      el("button", { class: "knap lille", onclick: () => vaelgFigur() }, `Du er ${spil.karakter.navn} · Skift figur`)));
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

let karakterer = [];

function brugKarakter(k) {
  spil.karakter = k;
  spil.hoved = k.hoveder.glad;
  spil.farver = k.farver;
}

function vaelgFigur() {
  spil.skiftScene(new KaraktervalgScene(karakterer, (k) => {
    brugKarakter(k);
    spil.tilMenu();
  }));
}

// ---------- Start ----------

(async () => {
  karakterer = await hentKarakterer();
  spil.karakterer = karakterer;
  const gemt = karakterer.find((k) => k.id === gemtKarakterId());
  if (gemt) {
    brugKarakter(gemt);
    spil.tilMenu();
  } else vaelgFigur();
})();
