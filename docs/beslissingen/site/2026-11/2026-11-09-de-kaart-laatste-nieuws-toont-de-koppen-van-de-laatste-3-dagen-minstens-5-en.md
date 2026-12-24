# De kaart Laatste nieuws toont de koppen van de laatste 3 dagen, minstens 5 en hoogstens 20

- **Datum:** 9 november 2026
- **Besluit:** de kaart Laatste nieuws op de homepage toont de koppen van de 72 uur tot nu, minstens 5 en hoogstens 20.
  Onder de kop staat "N artikelen over de laatste T dagen".
  T is de ouderdom van de oudste getoonde kop in hele dagen, naar boven afgerond, minstens 1, met enkelvoud bij 1 ("1 artikel", "de laatste dag").
  De regel heeft de stijl `meta`.
  De link onder de lijst heet "Al het nieuws".
- **Waarom:** op acceptatie (25 oktober tot 9 november 2026, 106 koppen) had een venster van 3 dagen minstens 3, meestal 15 en in 90% van de uren hoogstens 21 koppen, met een piek van 51 na de 5-3 tegen Feyenoord.
  Tien vaste koppen verborgen toen 33 koppen, en reikten op rustige dagen een week terug.
  Met 3 dagen en 5 tot 20 toont de kaart meestal 16 koppen, en knipt het maximum in ongeveer 16% van de uren af.
  Een T die de echte ouderdom van de lijst volgt, klopt altijd, ook als de 5 of de 20 de lijst bepaalt.
  Een venster van 72 uur verspringt niet om middernacht, anders dan kalenderdagen.
  "Al het nieuws" is beter Nederlands dan "Alle nieuws".
- **Gevolg:** `getHeadlines` haalt de 20 nieuwste koppen op (vijf minuten in het geheugen), en `headlinesOfTheWindow` in `src/headlines.ts` kiest er bij elk bezoek de lijst uit, zodat het venster met de klok meeloopt.
  `firstHeadlines` is vervangen door `fewestHeadlines`, `mostHeadlines` en `headlineWindowDays`.
- **Alternatieven:** 4 dagen met hoogstens 30 koppen (meer nieuws, maar een langere homepage).
  Altijd "3 dagen" in de regel, ook als de lijst verder teruggaat of korter is.
  De regel weglaten als de 5 of de 20 geldt.
  Kalenderdagen in Nederlandse tijd, of "vandaag" bij één dag.
  De regel in dezelfde grootte als de koppen.
