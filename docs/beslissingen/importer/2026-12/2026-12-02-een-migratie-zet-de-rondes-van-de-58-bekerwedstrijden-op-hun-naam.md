# Een migratie zet de rondes van de 58 bekerwedstrijden op hun naam

- **Datum:** 2 december 2026
- **Besluit:** de migratie `0122_set_old_cup_round_names` zet de 58 rijen op hun naam, en de importer schrijft dezelfde namen (#1866).
  De migratie vindt elke rij op seizoen, tegenstander en opgeslagen datum, en raakt alleen rijen met de bron `oude-fansite` en een ronde `Wedstrijd N` in de `KNVB Beker`.
  Ze kan opnieuw draaien.
- **Waarom:** de migratie zet de namen bij de deploy op de plaats, en de importer zet ze niet terug.
  De nieuwe namen lijken niet op `Wedstrijd N`, dus de sleutel (seizoen, competitie, ronde) botst nergens, en de importer vindt de rijen daarna onder dezelfde sleutel en maakt er geen tweede van.
- **Alternatieven:** alleen de importer, en wachten op de run van de Operator.
