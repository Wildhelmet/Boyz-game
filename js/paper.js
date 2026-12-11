// Værktøjer til papir-/pap-looket: tilfældighed med frø, papirtekstur og
// "klippede" kanter, så alt ser håndlavet ud.

// Lille deterministisk tilfældighedsgenerator (mulberry32).
export function rng(seed) {
  let a = (seed >>> 0) || 1;
  return function () {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Tal mellem -1 og 1 ud fra to heltal. Bruges til stopmotion-"boil".
export function hash(a, b = 0) {
  let h = Math.imul(a | 0, 374761393) + Math.imul(b | 0, 668265263);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h ^= h >>> 16;
  return ((h >>> 0) / 4294967295) * 2 - 1;
}

export function lavLaerred(w, h) {
  const c = document.createElement("canvas");
  c.width = Math.max(1, Math.ceil(w));
  c.height = Math.max(1, Math.ceil(h));
  return c;
}

// Tegner papirfibre og pletter oven i det, der allerede er tegnet
// (brug efter clip, så teksturen kun lander på formen).
export function papirTekstur(ctx, w, h, seed = 1, styrke = 1) {
  const r = rng(seed);
  ctx.save();
  // Bløde pletter
  for (let i = 0; i < 10; i++) {
    const x = r() * w, y = r() * h, rad = (0.2 + r() * 0.5) * Math.max(w, h);
    const g = ctx.createRadialGradient(x, y, 0, x, y, rad);
    const lys = r() > 0.5;
    g.addColorStop(0, lys ? `rgba(255,255,255,${0.10 * styrke})` : `rgba(80,50,20,${0.08 * styrke})`);
    g.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  }
  // Fibre
  const antal = Math.floor((w * h) / 90);
  for (let i = 0; i < antal; i++) {
    const x = r() * w, y = r() * h, l = 1 + r() * 4, a = r() * Math.PI;
    ctx.strokeStyle = r() > 0.5 ? `rgba(255,255,255,${0.18 * styrke})` : `rgba(60,40,20,${0.12 * styrke})`;
    ctx.lineWidth = 0.6;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l);
    ctx.stroke();
  }
  ctx.restore();
}

// Gør en liste af punkter "klippet med saks": deler lange kanter op og
// skubber punkterne en anelse.
export function klippetKant(punkter, ru = 1.2, seed = 1, lukket = true) {
  const r = rng(seed);
  const ud = [];
  const n = punkter.length;
  const kanter = lukket ? n : n - 1;
  for (let i = 0; i < kanter; i++) {
    const [x1, y1] = punkter[i];
    const [x2, y2] = punkter[(i + 1) % n];
    const len = Math.hypot(x2 - x1, y2 - y1);
    const trin = Math.max(1, Math.round(len / 7));
    for (let s = 0; s < trin; s++) {
      const t = s / trin;
      ud.push([x1 + (x2 - x1) * t + (r() - 0.5) * ru * 2, y1 + (y2 - y1) * t + (r() - 0.5) * ru * 2]);
    }
  }
  if (!lukket) ud.push(punkter[n - 1]);
  return ud;
}

export function sti(ctx, punkter) {
  ctx.beginPath();
  punkter.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.closePath();
}

// Punkter langs en ellipse.
export function ellipsePunkter(cx, cy, rx, ry, n = 28) {
  const p = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    p.push([cx + Math.cos(a) * rx, cy + Math.sin(a) * ry]);
  }
  return p;
}

// Afrundet rektangel/trapez som punkter (til kropsdele).
export function trapezPunkter(wTop, wBund, h, rund = 4) {
  const p = [];
  const hjoerner = [
    [-wTop / 2, 0], [wTop / 2, 0], [wBund / 2, h], [-wBund / 2, h],
  ];
  for (let i = 0; i < 4; i++) {
    const a = hjoerner[(i + 3) % 4], b = hjoerner[i], c = hjoerner[(i + 1) % 4];
    const ab = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const bc = Math.hypot(c[0] - b[0], c[1] - b[1]);
    const r1 = Math.min(rund, ab / 2), r2 = Math.min(rund, bc / 2);
    p.push([b[0] + ((a[0] - b[0]) / ab) * r1, b[1] + ((a[1] - b[1]) / ab) * r1]);
    p.push([b[0] + ((c[0] - b[0]) / bc) * r2, b[1] + ((c[1] - b[1]) / bc) * r2]);
  }
  return p;
}

// Laver et stykke "pap" ud fra en form. Returnerer et lærred og hvor
// formens (0,0) ligger i lærredet. Formen tegnes i opløsning `res`.
export function papStykke(punkter, { farve = "#d8c6a5", seed = 1, res = 3, kant = "rgba(40,25,15,.55)", ru = 0.8, efter } = {}) {
  const kp = klippetKant(punkter, ru, seed);
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (const [x, y] of kp) {
    minX = Math.min(minX, x); minY = Math.min(minY, y);
    maxX = Math.max(maxX, x); maxY = Math.max(maxY, y);
  }
  const pad = 3;
  const w = maxX - minX + pad * 2, h = maxY - minY + pad * 2;
  const c = lavLaerred(w * res, h * res);
  const ctx = c.getContext("2d");
  ctx.scale(res, res);
  ctx.translate(pad - minX, pad - minY);
  sti(ctx, kp);
  ctx.fillStyle = farve;
  ctx.fill();
  ctx.save();
  ctx.clip();
  ctx.translate(minX - pad, minY - pad);
  papirTekstur(ctx, w, h, seed + 7);
  ctx.restore();
  if (efter) {
    ctx.save();
    sti(ctx, kp);
    ctx.clip();
    efter(ctx);
    ctx.restore();
  }
  sti(ctx, kp);
  ctx.strokeStyle = kant;
  ctx.lineWidth = 1;
  ctx.stroke();
  return { laerred: c, ox: pad - minX, oy: pad - minY, res, w, h };
}

// Tegn et papstykke, så formens (0,0) lander i (x,y).
export function tegnStykke(ctx, s, x = 0, y = 0) {
  ctx.drawImage(s.laerred, x - s.ox, y - s.oy, s.w, s.h);
}

// En messing-splitnål (som holder papdukkens led sammen).
export function splitnaal(ctx, x, y, r = 2.2) {
  ctx.save();
  ctx.fillStyle = "#a8873e";
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "rgba(255,240,190,.8)";
  ctx.beginPath();
  ctx.arc(x - r * 0.3, y - r * 0.3, r * 0.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "rgba(60,40,10,.7)";
  ctx.lineWidth = 0.5;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}
