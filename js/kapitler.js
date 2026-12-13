// Kapitel-strukturen. Hvert minispil er et kapitel med samme opbygning:
//   1) intro   – fortælle-kort
//   2) opgave  – selve minispillet (en OpgaveScene)
//   3) slutning – fortælle-kort
// Nye kapitler laves som en fil i js/chapters/ og tilføjes i listen nedenfor.

import { el } from "./engine.js";
import demo from "./chapters/demo.js";
import spar from "./chapters/spar.js";
import sauna from "./chapters/sauna.js";
import strand from "./chapters/strand.js";
export { OpgaveScene } from "./opgave.js";

export const KAPITLER = [
  demo,
  spar,
  sauna,
  strand,
  // Kapitel 1-5 kommer her, når temaerne er besluttet.
];

const KLARET_NOEGLE = "boyz.klaret";

export function klaredeKapitler() {
  try { return JSON.parse(localStorage.getItem(KLARET_NOEGLE)) || []; } catch (e) { return []; }
}

function markerKlaret(id) {
  const k = klaredeKapitler();
  if (!k.includes(id)) k.push(id);
  try { localStorage.setItem(KLARET_NOEGLE, JSON.stringify(k)); } catch (e) { /* */ }
}

// Et kapitel kan låses op på en bestemt dato, fx "2027-02-01".
export function erLaast(kapitel) {
  return !!laasGrund(kapitel);
}

// Hvorfor er kapitlet låst? null = åbent.
//   { type: "dato" }            – åbner først på `aabner`-datoen
//   { type: "kraever", kapitel } – man skal klare et andet kapitel først
//                                (`kraever: "id"` eller `kraever: ["id1", "id2"]`)
export function laasGrund(kapitel) {
  if (new URLSearchParams(location.search).has("alt")) return null; // ?alt låser alt op (til test)
  if (kapitel.aabner && new Date() < new Date(kapitel.aabner + "T00:00:00")) return { type: "dato" };
  const kraever = [].concat(kapitel.kraever || []);
  const mangler = kraever.find((id) => !klaredeKapitler().includes(id));
  if (mangler) return { type: "kraever", kapitel: KAPITLER.find((k) => k.id === mangler) };
  return null;
}

export async function koerKapitel(spil, kapitel) {
  spil.rydUI();
  const scene = kapitel.lavScene(spil);
  spil.skiftScene(scene);
  await spil.fortael(typeof kapitel.intro === "function" ? kapitel.intro(spil) : kapitel.intro);
  if (spil.scene !== scene) return;
  scene.begynd(spil);
  await scene.faerdig;
  if (spil.scene !== scene) return;
  scene.skjulHud(spil);
  // outro kan være en funktion, så slutningen afhænger af hvordan det gik
  await spil.fortael(typeof kapitel.outro === "function" ? kapitel.outro(spil, scene) : kapitel.outro);
  if (spil.scene !== scene) return;
  markerKlaret(kapitel.id);
  spil.tilMenu();
}
