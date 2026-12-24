# De lezer kent twee nieuwe schrijfwijzen van een gestaakte score, en een helemaal herspeelde wedstrijd is één wedstrijd

- **Datum:** 4 november 2026
- **Besluit:** een score met `Gestaakt` of `Gest.` en een minuut, met de stand ervoor of erna, is een gestaakte wedstrijd, net als `Gestaakt 82' (2 – 0)` (#684).
  Het blok dat hem afmaakt (hetzelfde als bij #548 en #678) geeft de eindstand en de dag, ook als de pagina de wedstrijd helemaal opnieuw laat spelen.
  De regel in `matches.note` verandert niet.
  - **De schrijfwijzen:** `Gest. 57' (0 – 0)` (2010/11) en `(0 – 0)<br />Gestaakt 1'` (2018/19).
    `Gest.` zonder minuut is een score die we niet kennen, en dus een waarschuwing of fout.
  - **Zonder restant:** een gestaakt blok zonder bruikbaar vervolg staat in `unread` bij de uitslagen van alle clubs, in elke schrijfwijze van de score.
    Voorheen deed dat alleen een blok met een gewone score en "gestaakt" in `report`.
- **Waarom:** Willem II – De Graafschap, Excelsior – NAC Breda, Feyenoord – VVV-Venlo en PEC Zwolle – FC Groningen zijn dezelfde soort wedstrijd als NAC Breda – sc Heerenveen (2025/26) en Excelsior – AZ (2011/12).
  Alleen de woorden van de score verschillen.
  Een herspeelde wedstrijd leest even goed als de eindstand van het tweede blok, want de stand telt de wedstrijd één keer.
  De pagina heeft geen veld dat een restant van een herspeelde wedstrijd onderscheidt, dus raden we niet.
- **Alternatieven:** de herspeelde wedstrijd een fout of waarschuwing laten (de waarschuwing blijft dan elke import terugkomen, terwijl de uitslag klopt).
  Twee wedstrijden met een status (een kolom die elke lijst op de site moet kennen, voor wedstrijden van andere clubs).
  Een eigen regel in `matches.note` voor een herspeelde wedstrijd (de pagina laat het verschil niet zien).
