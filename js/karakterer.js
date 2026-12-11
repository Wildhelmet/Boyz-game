// ==========================================================
//  FIGURERNE  –  ret her for at skifte hoveder, navne og knapper
// ==========================================================
//
// Hoveder: billederne ligger i assets/hoveder/. Skriv filnavnet (uden mappe)
// ud for hvert udtryk:
//   glad   = standard (bruges hele tiden)
//   vinder = når man vinder kortspillet
//   taber  = når man taber kortspillet
// Billederne skal være PNG med gennemsigtig baggrund omkring hovedet.
// Spillet sætter selv den hvide papirkant på.
// Mangler et billede, tegner spillet et papir-hoved i stedet.
//
// stemme: hvor lys eller dyb figurens fjollede volapyk-stemme er (ca. 150-320).
// tshirt: navnet på det (påfundne) heavy metal-band på figurens t-shirt.
//
// Kortspillet "Spar er spar": hver figur har præcis 3 knapper.
// `vinder: true` betyder, at knappen vinder runden. Alle andre taber.
// `lammer: "dullan"` betyder, at knappen giver den figur en lammer.

export const KARAKTERER = [
  {
    id: "jewi",
    tshirt: "SPARDØD", // påfundet metal-band på t-shirten
    stemme: 260, // stemmehøjde (Hz) til den pjattede snak
    navn: "Jewi",
    hvem: "Jesper",
    hoveder: { glad: "foto-10.png", vinder: "foto-10.png", taber: "foto-05.png" },
    farver: { jakke: "#7a5a8c", jakkeMoerk: "#614672", bukser: "#3f3a4a" },
    knapper: [{ tekst: "F" }, { tekst: "f" }, { tekst: "Æf" }],
  },
  {
    id: "vaanne",
    tshirt: "LAMMER", // påfundet metal-band på t-shirten
    stemme: 200, // stemmehøjde (Hz) til den pjattede snak
    navn: "Vånne",
    hvem: "Andreas",
    hoveder: { glad: "foto-07.png", vinder: "foto-09.png", taber: "foto-04.png" },
    farver: { jakke: "#b8442f", jakkeMoerk: "#963523", bukser: "#3f3530" },
    knapper: [
      { tekst: "5" },
      { tekst: "-5" },
      { tekst: "giv-Dullan-en-lammer", vinder: true, lammer: "dullan" },
    ],
  },
  {
    id: "dullan",
    tshirt: "TRUMF", // påfundet metal-band på t-shirten
    stemme: 165, // stemmehøjde (Hz) til den pjattede snak
    navn: "Dullan",
    hvem: "Troels",
    hoveder: { glad: "foto-11.png", vinder: "foto-11.png", taber: "foto-12.png" },
    farver: { jakke: "#5d7a4a", jakkeMoerk: "#4a6339", bukser: "#4a4038" },
    knapper: [{ tekst: "8" }, { tekst: "9" }, { tekst: "10" }],
  },
  {
    id: "ped",
    tshirt: "NUL STIK", // påfundet metal-band på t-shirten
    stemme: 300, // stemmehøjde (Hz) til den pjattede snak
    navn: "Ped",
    hvem: "Søren",
    hoveder: { glad: "foto-01.png", vinder: "foto-01.png", taber: "foto-14.png" },
    farver: { jakke: "#c98a2e", jakkeMoerk: "#a86f20", bukser: "#3b3a3f" },
    knapper: [{ tekst: "0" }, { tekst: "0" }, { tekst: "0" }],
  },
  {
    id: "sgarnet",
    tshirt: "KNÆGTEN", // påfundet metal-band på t-shirten
    stemme: 230, // stemmehøjde (Hz) til den pjattede snak
    navn: "Sgarnet",
    hvem: "Emil",
    hoveder: { glad: "foto-13.png", vinder: "foto-13.png", taber: "foto-08.png" },
    farver: { jakke: "#5f7896", jakkeMoerk: "#4b6180", bukser: "#4a4038" },
    knapper: [{ tekst: "3" }, { tekst: "4" }, { tekst: "5" }],
  },
];
