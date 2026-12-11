# Boyz tur 2027

Et lille 2D-spil til Boyz tur 2027. Kører i browseren på mobilen, ingen installation.

## Sådan virker det

- Når man starter, tager man en selfie. Hovedet klippes ud som et papir-udklip og sættes på en lille papdukke.
- Billedet gemmes kun i telefonens browser. Det sendes aldrig nogen steder hen.
- Spillet er delt op i kapitler. Hvert kapitel har samme opbygning: intro (fortælle-kort), opgave (minispillet) og slutning.

## Filer

| Fil | Hvad den gør |
| --- | --- |
| `index.html` | Siden der åbnes |
| `css/style.css` | Udseende på knapper og kort (papir-look) |
| `js/engine.js` | Motoren: lærred, stopmotion-ur (12 billeder/sek), scener, tryk, fortælle-kort |
| `js/paper.js` | Papirtekstur, klippede kanter, splitnåle |
| `js/puppet.js` | Papdukken og dens animationer (stå, gå, vink, jubel) |
| `js/selfie.js` | Kamera, udklip af hovedet |
| `js/kulisse.js` | Baggrund af revet papir |
| `js/kapitler.js` | Listen over kapitler og hvordan et kapitel afvikles |
| `js/opgave.js` | Grundklasse for et minispil |
| `js/chapters/demo.js` | Demo-kapitlet "Prøvetur" (skabelon for nye kapitler) |

## Nyt kapitel

1. Kopiér `js/chapters/demo.js` til fx `js/chapters/kapitel1.js` og skift id, titel, tekster og opgave.
2. Tilføj det i listen `KAPITLER` i `js/kapitler.js`.
3. Sæt `aabner: "2027-02-01"` hvis det først skal åbne på en dato. Tilføj `?alt` til linket for at teste låste kapitler.

## Test lokalt

Kør `python3 -m http.server` i mappen og åbn http://localhost:8000. Kameraet virker kun over https eller på localhost.

Skrifttype: Patrick Hand (SIL Open Font License, se `assets/fonts/OFL-LICENSE.txt`).
