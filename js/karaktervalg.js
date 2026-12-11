// Karaktervalg: "Spil som ..." – erstatter selfien indtil videre.

import { el } from "./engine.js";
import { Kulisse } from "./kulisse.js";
import { gemKarakterId } from "./hoveder.js";

export class KaraktervalgScene {
  constructor(karakterer, naarValgt) {
    this.karakterer = karakterer;
    this.naarValgt = naarValgt;
    this.kulisse = new Kulisse();
  }

  start(spil) {
    spil.rydUI();
    const gitter = el("div", { class: "figurer" });
    this.karakterer.forEach((k, i) => {
      const billede = el("img", { src: k.hoveder.glad.toDataURL("image/png"), alt: "" });
      gitter.append(el("button", {
        class: "figur papir",
        style: `--drej:${[-2, 1.5, -1, 2, -1.5][i % 5]}deg`,
        onclick: () => {
          gemKarakterId(k.id);
          this.naarValgt(k);
        },
      }, billede, el("span", {}, k.navn)));
    });
    spil.ui.append(el("div", { class: "skaerm", style: "justify-content:flex-start;padding-top:calc(24px + env(safe-area-inset-top))" },
      el("h1", { class: "titel", style: "font-size:clamp(36px,10vw,52px)" }, "Spil som…"),
      gitter));
  }

  tegn(ctx, spil) {
    this.kulisse.tegn(ctx, spil);
  }
}
