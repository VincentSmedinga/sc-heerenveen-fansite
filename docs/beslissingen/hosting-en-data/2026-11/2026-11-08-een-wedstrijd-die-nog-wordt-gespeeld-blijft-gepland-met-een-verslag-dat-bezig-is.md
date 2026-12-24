# Een wedstrijd die nog wordt gespeeld blijft "gepland", met een verslag dat `bezig` is

- **Datum:** 8 november 2026
- **Besluit:** een wedstrijd met een verslag dat nog wordt ingevuld terwijl hij wordt gespeeld, blijft `scheduled` in `matches`, zonder uitslag (#906).
  - **Wanneer:** vanaf de dag van de wedstrijd (Nederlandse tijd) mag een wedstrijd met status `scheduled` een verslag hebben, tot hij `played` is (`mayHaveReport` in `@fansite/db/match-reports`).
    Voor een wedstrijd van een latere dag, een uitgestelde en een afgelaste wedstrijd blijft het zoals het was.
  - **De regels:** `checkMatchReport` laat voor een `scheduled` wedstrijd de regel "alleen een gespeelde wedstrijd" los.
    Een verslag dat `klaar` is, krijgt daar de fout `match-not-finished` ("De wedstrijd is nog niet afgelopen"), die niet structureel is, dus het verslag wordt als `bezig` bewaard.
    De regel dat de doelpunten optellen tot de uitslag telt pas als de wedstrijd een uitslag heeft, zoals hij al deed (zonder uitslag slaat hij over).
  - **De doelpunten** van zo'n wedstrijd staan in `match_goals`, gemarkeerd als die van de redactie (`goals_edited`), maar tellen nergens mee: `withGoals` in `queries.ts` leest alleen de doelpunten van een gespeelde wedstrijd, en `readPlayerReportStats` en `findReportGoalDifferences` namen al alleen gespeelde wedstrijden.
    De lijsten, de topscorers, de standen en de cijfers veranderen dus niet door een tussenstand.
  - **Wanneer "Live":** `phaseOf` zegt `live` vanaf de aftrap (zonder bekende aftrap: vanaf de dag), en `upcoming` ervoor.
    Een wedstrijd met status `played` heeft geen fase, ook niet met een verslag dat `bezig` is.
  - **De knop "Wedstrijd afgelopen"** (`finishMatch` in `apps/site/src/beheer/match-reports.ts`) zet de uitslag uit de bevestigde stand, de status op `played` en `result_set_at` op het moment, als invoer van de redactie (`result_edited` in `match_edits`) met een regel `match.edit` in het logboek.
    Het verslag blijft `bezig`.
    Is de wedstrijd al `played` (de import was eerst), dan schrijft de knop niets.
  - **Geen migratie:** de tabellen hadden niets dat een verslag aan de status koppelde.
- **Waarom:** een tussenstand in `matches` komt in elke lijst en elk cijfer, en de import van Wikipedia zou na elk doelpunt een verschil melden.
  De uitslag uit de doelpunten van het verslag is de eindstand die bezoekers meteen willen zien, en de import loopt uren tot dagen achter.
- **Alternatieven:** de wedstrijd meteen op `played` zetten met een lopende uitslag; de eindstand zelf intikken in plaats van uit de doelpunten te nemen; een eigen kolom `live` of een eigen tabel voor een lopende stand (meer om bij te houden, en de import kent hem niet).
