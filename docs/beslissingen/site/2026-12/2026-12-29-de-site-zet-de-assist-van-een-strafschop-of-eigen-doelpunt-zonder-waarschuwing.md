# De site zet de assist van een strafschop of eigen doelpunt zonder waarschuwing op "Geen assist"

- **Datum:** 29 december 2026
- **Besluit:** komt er bij een strafschop of eigen doelpunt een assist mee, dan bewaart de site "Geen assist", zonder fout of waarschuwing (#2842).
  Dat geldt voor het formulier, het scherm voor tijdens de wedstrijd, een geplakt verslag, bewaarde invoer en een bewaard verslag dat weer opent.
  Ook het formulier van de wedstrijd bewaart zo'n doelpunt met "Geen assist", en haalt de markering weg als een strafschop een gewoon doelpunt wordt.
  Bij een geplakte tekst valt de naam achter "assist" dan weg, ook als die niet in de opstelling staat.
  De regels in `packages/shared` blijven zoals ze zijn.
- **Waarom:** bij deze doelpunten kan er geen assist zijn, dus er is niets te vragen.
- **Alternatieven:** een fout tonen als er een speler gekozen was; alleen de browser laten kiezen, maar dan niet zonder JavaScript.
