// Grundklasse for et minispil (opgaven i et kapitel).

import { el } from "./engine.js";

// Kald this.klaret() når opgaven er løst.
export class OpgaveScene {
  constructor() {
    this.aktiv = false;
    this.faerdig = new Promise((ok) => (this._loes = ok));
  }

  // Kaldes når intro-kortene er læst. Her starter spillet.
  begynd(spil) {
    this.aktiv = true;
  }

  klaret() {
    if (!this.aktiv) return;
    this.aktiv = false;
    this._loes();
  }

  // Øverste linje med mål-tekst og en tilbage-knap
  visHud(spil, tekst) {
    if (!this._hudTekst) {
      this._hudTekst = el("div", { class: "maal papir" });
      spil.ui.append(el("div", { class: "hud" },
        el("button", { class: "knap lille", onclick: () => spil.tilMenu() }, "‹ Menu"),
        this._hudTekst));
    }
    this._hudTekst.textContent = tekst;
  }

  skjulHud(spil) {
    if (this._hudTekst) this._hudTekst.parentElement.remove();
    this._hudTekst = null;
  }
}
