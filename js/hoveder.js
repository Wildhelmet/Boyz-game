// Indlæser figurernes hoveder og giver dem en hvid papirkant, så de ligner
// udklip. Hvis et billede mangler, tegnes et simpelt papir-hoved i stedet.

import { KARAKTERER } from "./karakterer.js";
import { STANDARD_FARVER } from "./puppet.js";
import { lavLaerred, klippetKant, ellipsePunkter, sti, papirTekstur, rng } from "./paper.js";

const MAPPE = "assets/hoveder/";
const UDTRYK = ["glad", "vinder", "taber"];
const VALGT_NOEGLE = "boyz.karakter";

let _cache = null;

// Henter alle figurer med færdige hoved-lærreder. Kaldes én gang.
export function hentKarakterer() {
  if (!_cache) {
    _cache = Promise.all(KARAKTERER.map(async (k, nr) => {
      const hoveder = {};
      await Promise.all(UDTRYK.map(async (u) => {
        const fil = k.hoveder && k.hoveder[u];
        const img = fil ? await hentBillede(MAPPE + fil) : null;
        hoveder[u] = img ? papirKant(img, nr * 7 + u.length) : tegnetHoved(nr, u);
      }));
      return { ...k, hoveder, farver: { ...STANDARD_FARVER, ...(k.farver || {}) } };
    }));
  }
  return _cache;
}

export function gemtKarakterId() {
  try { return localStorage.getItem(VALGT_NOEGLE); } catch (e) { return null; }
}

export function gemKarakterId(id) {
  try { localStorage.setItem(VALGT_NOEGLE, id); } catch (e) { /* privat tilstand */ }
}

function hentBillede(url) {
  return new Promise((ok) => {
    const img = new Image();
    img.onload = () => ok(img);
    img.onerror = () => ok(null);
    img.src = url;
  });
}

// Sæt en klippet hvid papirkant rundt om et udklippet hoved (gennemsigtig PNG).
function papirKant(img, seed = 1) {
  const H = 300;
  const s = H / img.height;
  const w = Math.round(img.width * s), h = H;
  const kant = 7, pad = kant + 4;
  const B = w + pad * 2, HH = h + pad * 2;

  // Silhuet af hovedet, gjort lidt større i alle retninger = papirkanten
  const silhuet = (r, farve) => {
    const c = lavLaerred(B, HH);
    const x = c.getContext("2d");
    const n = 20;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      x.drawImage(img, pad + Math.cos(a) * r, pad + Math.sin(a) * r, w, h);
    }
    x.globalCompositeOperation = "source-in";
    x.fillStyle = farve;
    x.fillRect(0, 0, B, HH);
    return c;
  };

  const ud = lavLaerred(B, HH);
  const u = ud.getContext("2d");
  u.drawImage(silhuet(kant + 1.5, "rgba(60,40,25,.55)"), 0, 0);
  const papir = silhuet(kant, "#f3ead8");
  const p = papir.getContext("2d");
  p.globalCompositeOperation = "source-atop";
  papirTekstur(p, B, HH, seed, 1.5);
  u.drawImage(papir, 0, 0);
  // Selve fotoet, lidt varmere og med mere kontrast, så det ligner et trykt udklip
  u.save();
  u.filter = "contrast(1.12) saturate(1.1) sepia(.12)";
  u.drawImage(img, pad, pad, w, h);
  u.restore();
  return ud;
}

// ---------- Reserve: tegnet papir-hoved med udtryk ----------

const HAAR = ["#4a3324", "#c9a25a", "#2b231f", "#8a5a33", "#6b6158"];

function tegnetHoved(nr, udtryk) {
  const B = 200, H = 260;
  const c = lavLaerred(B, H);
  const ctx = c.getContext("2d");
  const r = rng(nr + 5);
  const ydre = klippetKant(ellipsePunkter(B / 2, H / 2, B / 2 - 4, H / 2 - 4, 40), 2.5, 11 + nr);
  sti(ctx, ydre);
  ctx.fillStyle = "#f4ecdc";
  ctx.fill();
  const indre = klippetKant(ellipsePunkter(B / 2, H / 2, B / 2 - 16, H / 2 - 16, 40), 2, 12 + nr);
  sti(ctx, indre);
  ctx.fillStyle = "#e3b48c";
  ctx.fill();
  ctx.save();
  ctx.clip();
  papirTekstur(ctx, B, H, 5 + nr, 2);
  ctx.fillStyle = HAAR[nr % HAAR.length];
  const t = 55 + r() * 30;
  sti(ctx, klippetKant([[0, 0], [B, 0], [B, t + 10], [150, t - 12], [100, t + 4], [50, t - 14], [0, t + 15]], 3, 4 + nr));
  ctx.fill();
  ctx.restore();

  ctx.fillStyle = ctx.strokeStyle = "#2b231f";
  ctx.lineWidth = 6;
  ctx.lineCap = "round";
  if (udtryk === "vinder") {
    // Lukkede, glade øjne og stor åben mund
    for (const x of [72, 128]) { ctx.beginPath(); ctx.arc(x, 132, 11, Math.PI * 1.1, Math.PI * 1.9); ctx.stroke(); }
    ctx.beginPath(); ctx.arc(100, 160, 32, 0, Math.PI); ctx.closePath(); ctx.fill();
  } else {
    for (const x of [72, 128]) { ctx.beginPath(); ctx.ellipse(x, 128, 9, 12, 0, 0, Math.PI * 2); ctx.fill(); }
    ctx.beginPath();
    if (udtryk === "taber") {
      ctx.arc(100, 205, 30, 1.25 * Math.PI, 1.75 * Math.PI);
      ctx.stroke();
      ctx.fillStyle = "#7fb2d6";
      ctx.beginPath(); ctx.ellipse(132, 152, 5, 8, 0, 0, Math.PI * 2); ctx.fill();
    } else {
      ctx.arc(100, 165, 30, 0.2 * Math.PI, 0.8 * Math.PI);
      ctx.stroke();
    }
  }
  sti(ctx, indre);
  ctx.lineWidth = 2;
  ctx.strokeStyle = "rgba(40,25,15,.5)";
  ctx.stroke();
  return c;
}
