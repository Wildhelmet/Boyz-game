# Boyz tur 2027

Et lille 2D-spil til Boyz tur 2027. Kører i browseren på mobilen, ingen installation.

## Sådan virker det

- Når man starter, vælger man sin figur: Jewi, Vånne, Dullan, Ped eller Sgarnet. Hovedet (et udklippet foto) sættes på en lille papdukke.
- Selfie-kameraet (`js/selfie.js`) er sat på pause og kan kobles på igen senere.
- Spillet er delt op i kapitler. Hvert kapitel har samme opbygning: intro (fortælle-kort), opgave (minispillet) og slutning.

## Filer

| Fil | Hvad den gør |
| --- | --- |
| `index.html` | Siden der åbnes |
| `css/style.css` | Udseende på knapper og kort (papir-look) |
| `js/engine.js` | Motoren: lærred, stopmotion-ur (12 billeder/sek), scener, tryk, fortælle-kort |
| `js/paper.js` | Papirtekstur, klippede kanter, splitnåle |
| `js/puppet.js` | Papdukken og dens animationer (stå, gå, vink, jubel) |
| `js/karakterer.js` | **Figurerne: navne, hoved-billeder og kortspil-knapper. Ret her.** |
| `js/hoveder.js` | Indlæser hovederne og sætter papirkant på |
| `js/karaktervalg.js` | Skærmen "Spil som…" |
| `assets/hoveder/` | Udklippede hoveder (foto-01.png … foto-13.png) |
| `js/chapters/spar.js` | Kapitel 1: kortspillet "Spar er spar" |
| `js/chapters/sauna.js` | Kapitel 2: "Saunagus" – tryk på øllen før hovederne eksploderer (sværhedsgrad øverst i filen) |
| `js/chapters/strand.js` | Kapitel 3: "Strandhygge" – skyd med slangebøssen og smadr Tomas Sebakis guitar (sværhedsgrad øverst i filen) |
| `js/selfie.js` | Kamera, udklip af hovedet (på pause) |
| `js/kulisse.js` | Baggrund af revet papir |
| `js/kapitler.js` | Listen over kapitler og hvordan et kapitel afvikles |
| `js/opgave.js` | Grundklasse for et minispil |
| `js/chapters/demo.js` | Demo-kapitlet "Prøvetur" (skabelon for nye kapitler) |

## Skift et hoved

Åbn `js/karakterer.js` og skriv et andet filnavn ud for `glad`, `vinder` eller `taber`. Nye hoveder lægges i `assets/hoveder/` som PNG med gennemsigtig baggrund.

## Nyt kapitel

1. Kopiér `js/chapters/demo.js` til fx `js/chapters/kapitel1.js` og skift id, titel, tekster og opgave.
2. Tilføj det i listen `KAPITLER` i `js/kapitler.js`, og tilføj filnavnet i listen `FILER` i `index.html` (så telefonerne altid henter den nyeste version og ikke en gammel fra cachen).
3. Sæt `kraever: ["demo", "spar"]` hvis andre baner skal klares først.
4. Sæt `aabner: "2027-02-01"` hvis det først skal åbne på en dato. Tilføj `?alt` til linket for at teste låste kapitler.

## Test lokalt

Kør `python3 -m http.server` i mappen og åbn http://localhost:8000. Kameraet virker kun over https eller på localhost.

Skrifttype: Patrick Hand (SIL Open Font License, se `assets/fonts/OFL-LICENSE.txt`).
