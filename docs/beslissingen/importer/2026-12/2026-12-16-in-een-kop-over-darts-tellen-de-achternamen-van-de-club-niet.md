# In een kop over darts tellen de achternamen van de club niet

- **Datum:** 16 december 2026
- **Besluit:** in een kop met een woord uit darts, of met de volledige naam "Danny Noppert", tellen de achternamen uit `clubSurnames` niet mee (#2143).
  De woorden staan in `dartsWords` en de naam staat in `namesakePeople`, beide in `apps/importer/src/relevance-terms.ts`.
  De andere regels blijven: "sc Heerenveen", een clublegende, een volledige naam van iemand van de club, "Heerenveen" en de tegenstander.
  `noppert` staat daarnaast in `sharedSurnames`, dus met alleen een voetbalwoord is een kop `doubtful`.
- **Waarom:** darter Danny Noppert heeft de achternaam van keeper Andries Noppert, en een kop over darts heeft ook woorden als "wint" en "verliest".
  Op 15 december 2026 stond zo een liveblog over het WK darts op de site, van zeven kranten van DPG Media.
  Het dartswoord houdt de meeste koppen over darts weg, ook uit de mail over twijfelgevallen.
  Niet elke kop over de darter heeft zo'n woord, zoals "Noppert wint eerste partij op het WK".
  Daarom is een voetbalwoord alleen niet meer genoeg.
  Op de kopie van acceptatie van 15 december 2026 hing geen kop over de keeper daarvan af.
- **Nadeel:** een kop over de keeper met alleen de achternaam en een voetbalwoord is nu `doubtful`, en een redacteur beslist.
  Een kop over darts die ook "Heerenveen" of de tegenstander van een wedstrijd noemt, kan nog `relevant` zijn.
- **Alternatieven:** alleen de woorden uit darts, waarmee een kop zonder zo'n woord nog op de site komt.
  Alleen `noppert` in `sharedSurnames`, waarmee elke kop over darts bij de twijfelgevallen en in de mail komt.
