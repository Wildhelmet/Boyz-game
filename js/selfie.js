// Selfie: tag et billede med frontkameraet og klip hovedet ud som et
// papir-udklip. Billedet bliver på telefonen (gemmes kun i browseren).

import { el } from "./engine.js";
import { lavLaerred, klippetKant, ellipsePunkter, sti, papirTekstur } from "./paper.js";

const GEMME_NOEGLE = "boyz.hoved";
const UD_B = 200, UD_H = 275;

// Ovalen i kamerarammen (skal matche .oval i style.css)
const OVAL = { cx: 0.5, cy: 0.46, b: 0.62, h: 0.64 };

export function hentGemtHoved() {
  return new Promise((ok) => {
    let data = null;
    try { data = localStorage.getItem(GEMME_NOEGLE); } catch (e) { /* privat tilstand */ }
    if (!data) return ok(null);
    const img = new Image();
    img.onload = () => {
      const c = lavLaerred(img.width, img.height);
      c.getContext("2d").drawImage(img, 0, 0);
      ok(c);
    };
    img.onerror = () => ok(null);
    img.src = data;
  });
}

function gemHoved(c) {
  try { localStorage.setItem(GEMME_NOEGLE, c.toDataURL("image/png")); } catch (e) { /* fuld eller privat */ }
}

export function sletHoved() {
  try { localStorage.removeItem(GEMME_NOEGLE); } catch (e) { /* */ }
}

// Klip hovedet ud af et billede/video. `spejl` = spejlvend (frontkamera).
export function klipHoved(kilde, sw, sh, spejl = true) {
  // Den del af kilden, som kamerarammen (3:4, object-fit: cover) viser
  const ramme = 3 / 4;
  let vx = 0, vy = 0, vw = sw, vh = sh;
  if (sw / sh > ramme) { vw = sh * ramme; vx = (sw - vw) / 2; }
  else { vh = sw / ramme; vy = (sh - vh) / 2; }
  // Ovalens kasse
  const ow = vw * OVAL.b, oh = vh * OVAL.h;
  let ox = vx + vw * OVAL.cx - ow / 2;
  const oy = vy + vh * OVAL.cy - oh / 2;
  if (spejl) ox = sw - ox - ow; // Kilden er uspejlet, visningen er spejlet

  // 1) Foto-lag
  const foto = lavLaerred(UD_B, UD_H);
  const f = foto.getContext("2d");
  f.save();
  if (spejl) { f.translate(UD_B, 0); f.scale(-1, 1); }
  f.drawImage(kilde, ox, oy, ow, oh, 0, 0, UD_B, UD_H);
  f.restore();
  toneSomTryk(f, UD_B, UD_H);
  // Klip fotoet til en sakse-klippet oval
  const indre = klippetKant(ellipsePunkter(UD_B / 2, UD_H / 2, UD_B / 2 - 11, UD_H / 2 - 11, 44), 1.8, Date.now() % 1000);
  f.globalCompositeOperation = "destination-in";
  sti(f, indre);
  f.fill();

  // 2) Saml: hvid papirkant + foto + let tekstur
  const ud = lavLaerred(UD_B, UD_H);
  const u = ud.getContext("2d");
  const ydre = klippetKant(ellipsePunkter(UD_B / 2, UD_H / 2, UD_B / 2 - 3, UD_H / 2 - 3, 44), 2.6, 77);
  sti(u, ydre);
  u.fillStyle = "#f3ead8";
  u.fill();
  u.save();
  u.clip();
  papirTekstur(u, UD_B, UD_H, 3, 1.5);
  u.restore();
  u.drawImage(foto, 0, 0);
  u.save();
  sti(u, indre);
  u.clip();
  papirTekstur(u, UD_B, UD_H, 9, 0.6);
  u.restore();
  sti(u, ydre);
  u.strokeStyle = "rgba(40,25,15,.45)";
  u.lineWidth = 2;
  u.stroke();
  return ud;
}

// Lidt mere kontrast og varme, så fotoet ligner et udklip fra et blad.
function toneSomTryk(ctx, w, h) {
  let data;
  try { data = ctx.getImageData(0, 0, w, h); } catch (e) { return; }
  const d = data.data;
  const k = 1.18;
  for (let i = 0; i < d.length; i += 4) {
    let r = d[i], g = d[i + 1], b = d[i + 2];
    r = (r - 128) * k + 128 + 10;
    g = (g - 128) * k + 128 + 3;
    b = (b - 128) * k + 128 - 8;
    // Let posterisering giver et trykt look
    const p = 12;
    d[i] = Math.round(r / p) * p;
    d[i + 1] = Math.round(g / p) * p;
    d[i + 2] = Math.round(b / p) * p;
  }
  ctx.putImageData(data, 0, 0);
}

// ---------- Selfie-skærmen ----------

export class SelfieScene {
  constructor(naarFaerdig) {
    this.naarFaerdig = naarFaerdig; // kaldes med hoved-lærred (eller null = spring over)
    this.stroem = null;
  }

  start(spil) {
    this.spil = spil;
    this._visKamera();
  }

  forlad() {
    this._stopKamera();
  }

  tegn(ctx, spil) {
    ctx.fillStyle = "#3b2f2a";
    ctx.fillRect(0, 0, spil.B, spil.H);
  }

  _stopKamera() {
    if (this.stroem) {
      this.stroem.getTracks().forEach((t) => t.stop());
      this.stroem = null;
    }
  }

  async _visKamera() {
    const spil = this.spil;
    spil.rydUI();
    const video = el("video", { playsinline: "", autoplay: "", muted: "" });
    video.muted = true;
    const tekst = el("p", { class: "kamera-tekst" }, "Hold telefonen ud foran dig og få hele hovedet ind i ovalen.");
    const ramme = el("div", { class: "kamera-ramme" }, video, el("div", { class: "oval" }));
    const filInput = el("input", { type: "file", accept: "image/*", capture: "user", style: "display:none" });
    filInput.addEventListener("change", () => this._fraFil(filInput.files[0]));

    const tagKnap = el("button", { class: "knap roed", onclick: () => this._tag(video) }, "Tag billede");
    tagKnap.disabled = true;
    const filKnap = el("button", { class: "knap lille", onclick: () => filInput.click() }, "Vælg et billede i stedet");
    const springKnap = el("button", { class: "knap lille", onclick: () => this._afslut(null) }, "Spring over");

    spil.ui.append(el("div", { class: "skaerm" },
      el("h1", { class: "titel", style: "font-size:40px" }, "Hvem er du?"),
      ramme, tekst, tagKnap,
      el("div", { style: "display:flex;gap:10px;flex-wrap:wrap;justify-content:center" }, filKnap, springKnap),
      filInput));

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      tekst.textContent = "Kameraet kan ikke åbnes her. Vælg et billede i stedet.";
      return;
    }
    try {
      this.stroem = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "user", width: { ideal: 720 }, height: { ideal: 960 } },
        audio: false,
      });
      if (this.spil.scene !== this) return this._stopKamera();
      video.srcObject = this.stroem;
      await video.play().catch(() => {});
      tagKnap.disabled = false;
    } catch (e) {
      tekst.textContent = "Du sagde nej til kameraet (eller det er optaget). Du kan vælge et billede i stedet.";
    }
  }

  _tag(video) {
    if (!video.videoWidth) return;
    const hoved = klipHoved(video, video.videoWidth, video.videoHeight, true);
    this._stopKamera();
    this._visForslag(hoved);
  }

  _fraFil(fil) {
    if (!fil) return;
    const url = URL.createObjectURL(fil);
    const img = new Image();
    img.onload = () => {
      const hoved = klipHoved(img, img.naturalWidth, img.naturalHeight, false);
      URL.revokeObjectURL(url);
      this._stopKamera();
      this._visForslag(hoved);
    };
    img.src = url;
  }

  _visForslag(hoved) {
    const spil = this.spil;
    spil.rydUI();
    hoved.style.cssText = "width:min(50vw,200px);height:auto;filter:drop-shadow(4px 5px 0 rgba(0,0,0,.4));transform:rotate(-4deg)";
    spil.ui.append(el("div", { class: "skaerm" },
      el("h1", { class: "titel", style: "font-size:40px" }, "Flot!"),
      hoved,
      el("p", { class: "kamera-tekst" }, "Billedet bliver kun gemt på din telefon."),
      el("button", { class: "knap roed", onclick: () => { gemHoved(hoved); this._afslut(hoved); } }, "Brug det her"),
      el("button", { class: "knap lille", onclick: () => this._visKamera() }, "Prøv igen")));
  }

  _afslut(hoved) {
    this._stopKamera();
    this.spil.rydUI();
    this.naarFaerdig(hoved);
  }
}
