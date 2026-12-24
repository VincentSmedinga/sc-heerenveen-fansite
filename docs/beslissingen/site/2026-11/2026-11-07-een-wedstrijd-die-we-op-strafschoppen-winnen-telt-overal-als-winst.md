# Een wedstrijd die we op strafschoppen winnen, telt overal als winst

- **Datum:** 7 november 2026
- **Besluit:** een wedstrijd die we op strafschoppen winnen, telt overal waar de site winst, gelijkspel en verlies telt als winst, en een die we zo verliezen als verlies (#845).
  Doelpunten en doelsaldo tellen de serie niet mee: de uitslag van de wedstrijd is die na de verlenging.
  Besloten door de projecteigenaar.
- **Waarom:** een beker kent geen gelijkspel, en de kop van de wedstrijd laat de serie al beslissen.
- **Alternatieven:** gelijkspel laten tellen, zoals Wikipedia de uitslag schrijft; een eigen categorie "winst na strafschoppen" (veel extra uitleg voor weinig wedstrijden).
- **Keuzes bij het bouwen** (7 november 2026):
  - **Eén regel:** `resultOf` in `src/match-result.ts` geeft winst, gelijkspel of verlies, eerst naar de serie als die er is en anders naar de doelpunten; `letterOf` maakt er W, G of V van.
    De letters, de reeksen, Thuis en uit, de resultaten per hoofdtrainer, de kaart Hoe de wedstrijden verlopen, de opmerkelijke wedstrijden, de kaarten van een tegenstander en de score-donut gebruiken haar.
    De clubcijfers van `listClubRecords` in `packages/db` rekenen dezelfde regel in SQL uit (`coalesce` van de strafschoppen en de doelpunten).
  - **Wat op de doelpunten blijft:** doelpunten, doelsaldo, zonder tegendoelpunt, de grootste winst en het grootste verlies (die vragen een verschil in doelpunten, dat een serie niet heeft), de stand en de punten van de Eredivisie, de laatste vijf van de stand (`last-five.ts`) en de controle van de importer tegen de stand: de competitie kent geen strafschoppen.
  - **De score-donut** telt een stand met een serie apart van de gelijke spelen met dezelfde stand: 1–1 na strafschoppen staat bij Winst of Verloren, 1–1 zonder serie bij Gelijk.
  - **`ShortMatch`** krijgt `penaltiesFor` en `penaltiesAgainst`, voor de kleur van de uitslag; de regel toont geen serie.
    Een schermlezer hoort er "na strafschoppen 4 tegen 3" bij, omdat de kleur anders het enige teken van de winst is bij een stand van 1–1.
    De lijsten die wedstrijden kiezen (De nul gehouden, Doelpuntenmakers, de laatste vijf van de reeksen) geven de serie door; de grootste winst en het grootste verlies hebben nooit een serie.
    **Later:** 14 december 2026: de regel toont de serie wel, zoals "(4–5 n.s.)", want ook wie de kleur niet ziet, moet zien wie won (zie _`ShortMatch` toont na strafschoppen ook de stand van de serie_ in `designsysteem/`).
  - **Punten:** op de kaarten die 3 punten per winst rekenen over de beker, zoals Thuis en uit bij "Alle wedstrijden" en de kolom Punten van Tegenstanders, is een winst na strafschoppen 3 punten.
