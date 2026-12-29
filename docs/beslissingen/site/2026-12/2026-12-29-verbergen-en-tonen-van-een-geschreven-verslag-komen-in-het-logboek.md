# Verbergen en tonen van een geschreven verslag komen in het logboek

- **Datum:** 29 december 2026
- **Besluit:** verbergen en tonen van een geschreven verslag schrijven elk een regel in `audit_log`: `recap.hide` en `recap.show`, met het nummer van de wedstrijd.
  Er is geen reden en geen toelichting, en de regel bevat niets van de tekst.
  Een actie die niets verandert, schrijft niets.
- **Waarom:** de knop haalt tekst van de site om een klacht, en dan wil je later weten wie wat deed.
  Citaten (`quote.add`, `quote.remove`) en berichten (`item.hide`, `item.show`) werken ook met een eigen actie, en het scherm vraagt geen reden.
- **Alternatieven:** alleen het moment van verbergen bewaren, in `match_recaps.hidden_at`; `match.edit` met in de toelichting wat er gebeurde, wat het mengt met wijzigingen van de gegevens van een wedstrijd.
