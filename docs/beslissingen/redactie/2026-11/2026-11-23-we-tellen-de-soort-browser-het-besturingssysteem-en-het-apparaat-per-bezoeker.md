# We tellen de soort browser, het besturingssysteem en het apparaat per bezoeker per dag

- **Datum:** 23 november 2026
- **Besluit:** de site telt bezoekers per dag per soort browser, besturingssysteem en apparaat (telefoon, tablet, computer), uit de browsertekst, zonder versienummers, in de tabel `browser_visitors`.
  Een bezoeker telt één keer per dag, op het moment dat `visitor_hashes` zijn code voor het eerst toevoegt.
  De lijst is kort en vast, en staat in `apps/site/src/browser-kind.ts`.
- **Waarom:** het zegt hoeveel mensen op een telefoon kijken en of een browser achterblijft, en het is een totaal.
  De browsertekst zelf staat nog steeds nergens.
- **Alternatieven:** versienummers (meer kans om iemand te herkennen); schermgrootte en apparaatmodel (zijn een vingerafdruk); een externe dienst (breekt onze belofte).
- **Later:** sinds 22 december 2026 telt de site niet meer zelf (zie _De site telt zelf geen bezoeken meer_ in `redactie/`): de tabel `browser_visitors` is weg.
