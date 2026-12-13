// Den lille 2D-motor: lærred, stopmotion-ur, scener, tryk og fortælle-kort.

export const STOPMOTION_FPS = 12; // Billeder pr. sekund. Lavt = mere stopmotion.

// Logisk verdensstørrelse. Mindst 360 x 640 synlige enheder (portræt).
const MIN_B = 360;
const MIN_H = 640;

export class Spil {
  constructor(laerred, ui) {
    this.laerred = laerred;
    this.ctx = laerred.getContext("2d");
    this.ui = ui;
    this.scene = null;
    this.billede = 0;          // Stopmotion-billednummer (stiger 12 gange i sekundet)
    this.tid = 0;              // Sekunder siden start, i stopmotion-trin
    this._akk = 0;
    this._sidst = 0;
    this.hoved = null;         // Lærred med spillerens hoved

    this._tilpas = this._tilpas.bind(this);
    window.addEventListener("resize", this._tilpas);
    window.addEventListener("orientationchange", this._tilpas);
    this._tilpas();

    laerred.addEventListener("pointerdown", (e) => {
      if (!this.scene || !this.scene.tryk) return;
      const p = this.tilVerden(e.clientX, e.clientY);
      this.scene.tryk(p.x, p.y, this);
      // Scener der vil følge fingeren (fx en slangebøsse) får også flyt/slip
      if (this.scene.flyt || this.scene.slip) {
        try { laerred.setPointerCapture(e.pointerId); } catch (er) { /* */ }
      }
    });
    laerred.addEventListener("pointermove", (e) => {
      if (!this.scene || !this.scene.flyt) return;
      const p = this.tilVerden(e.clientX, e.clientY);
      this.scene.flyt(p.x, p.y, this);
    });
    for (const h of ["pointerup", "pointercancel"]) {
      laerred.addEventListener(h, (e) => {
        if (!this.scene || !this.scene.slip) return;
        const p = this.tilVerden(e.clientX, e.clientY);
        this.scene.slip(p.x, p.y, this);
      });
    }

    // Undgå zoom ved dobbelttryk på iOS
    document.addEventListener("dblclick", (e) => e.preventDefault(), { passive: false });

    requestAnimationFrame((t) => this._loekke(t));
  }

  _tilpas() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2.5);
    const cw = window.innerWidth, ch = window.innerHeight;
    this.laerred.width = Math.round(cw * dpr);
    this.laerred.height = Math.round(ch * dpr);
    this.skala = Math.min(cw / MIN_B, ch / MIN_H);
    this.B = cw / this.skala; // Verdens bredde
    this.H = ch / this.skala; // Verdens højde
    this.dpr = dpr;
    if (this.scene && this.scene.tilpas) this.scene.tilpas(this);
    this._tegn();
  }

  tilVerden(cx, cy) {
    return { x: cx / this.skala, y: cy / this.skala };
  }

  skiftScene(scene) {
    if (this.scene && this.scene.forlad) this.scene.forlad(this);
    this.scene = scene;
    if (scene.start) scene.start(this);
    if (scene.tilpas) scene.tilpas(this);
    this._tegn();
  }

  _loekke(t) {
    requestAnimationFrame((t2) => this._loekke(t2));
    if (!this._sidst) this._sidst = t;
    let dt = (t - this._sidst) / 1000;
    this._sidst = t;
    if (dt > 0.25) dt = 0.25; // Efter fanen har været skjult
    this._akk += dt;
    const trin = 1 / STOPMOTION_FPS;
    let skete = false;
    while (this._akk >= trin) {
      this._akk -= trin;
      this.billede++;
      this.tid += trin;
      if (this.scene && this.scene.opdater) this.scene.opdater(trin, this);
      skete = true;
    }
    // Der tegnes KUN når stopmotion-uret tikker. Det giver det hakkende look.
    if (skete) this._tegn();
  }

  _tegn() {
    const ctx = this.ctx;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, this.laerred.width, this.laerred.height);
    const s = this.skala * this.dpr;
    ctx.setTransform(s, 0, 0, s, 0, 0);
    if (this.scene && this.scene.tegn) this.scene.tegn(ctx, this);
  }

  // Skyggeforskydning i skærmpixels (canvas-skygger følger ikke transform).
  skygge(ctx, dx = 2, dy = 3, farve = "rgba(20,10,5,.35)") {
    const s = this.skala * this.dpr;
    ctx.shadowColor = farve;
    ctx.shadowOffsetX = dx * s;
    ctx.shadowOffsetY = dy * s;
    ctx.shadowBlur = 0;
  }

  // ---------- UI-hjælpere (HTML oven på lærredet) ----------

  rydUI() {
    this.ui.innerHTML = "";
  }

  // Vis en række fortælle-kort. Tryk for at gå videre. Returnerer et løfte.
  fortael(linjer) {
    return new Promise((faerdig) => {
      let i = 0;
      const kort = document.createElement("div");
      kort.className = "kort papir";
      const vis = () => {
        const l = typeof linjer[i] === "string" ? { tekst: linjer[i] } : linjer[i];
        kort.innerHTML = "";
        if (l.hvem) {
          const h = document.createElement("span");
          h.className = "hvem";
          h.textContent = l.hvem;
          kort.appendChild(h);
        }
        kort.appendChild(document.createTextNode(l.tekst));
        const v = document.createElement("span");
        v.className = "videre knap roed";
        v.textContent = "Fortsæt";
        kort.appendChild(v);
      };
      const naeste = (e) => {
        e.preventDefault();
        i++;
        if (i >= linjer.length) {
          lag.remove();
          faerdig();
        } else vis();
      };
      // Et usynligt lag fanger tryk over hele skærmen
      const lag = document.createElement("div");
      lag.style.cssText = "position:absolute;inset:0;";
      lag.appendChild(kort);
      lag.addEventListener("pointerdown", naeste);
      vis();
      this.ui.appendChild(lag);
    });
  }
}

// Hjælp til at lave HTML-elementer kort.
export function el(tag, attr = {}, ...boern) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attr)) {
    if (k.startsWith("on")) e.addEventListener(k.slice(2), v);
    else if (k === "class") e.className = v;
    else if (k === "html") e.innerHTML = v;
    else e.setAttribute(k, v);
  }
  for (const b of boern) if (b != null) e.append(b);
  return e;
}
