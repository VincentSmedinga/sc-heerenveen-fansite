# De gegevens van een wedstrijd heten wedstrijdgegevens, een link ernaar zegt wedstrijd en het deel van het formulier heet Details

- **Datum:** 29 december 2026
- **Besluit:** wat bezoekers en redacteuren over de gegevens van een wedstrijd lezen, heet niet langer "verslag" (#2917).
  - De opstelling, de doelpunten, de kaarten en de wissels samen heten "wedstrijdgegevens", of kort "gegevens".
  - Een link naar een gespeelde wedstrijd zegt "wedstrijd", met of zonder gegevens.
    "Voorbeschouwing" en "live verslag" blijven.
  - De schermen in Beheer staan op `/beheer/wedstrijden/<nummer>/gegevens` en daaronder.
    De oude adressen met `/verslag` verwijzen niet door.
  - Het deel van het formulier met de toeschouwers, de scheidsrechter, het stadion en de opmerking heet "Details", op `/beheer/wedstrijden/<nummer>/details`.
    In Kwaliteit heten de kolommen "Gegevens" (letter G) en "Details" (letter T).
  - "Verslag" betekent voortaan alleen de geschreven tekst.
  - Oudere beslissingen die "verslag" voor de gegevens gebruiken, lees je met deze woorden en adressen.
- **Waarom:** er komt een geschreven verslag bij een wedstrijd, en één woord voor twee dingen verwart.
  Het adres `/gegevens` was van het deel van het formulier, dus dat deel kreeg een andere naam.
- **Nadeel:** een bladwijzer naar een oud adres in Beheer geeft "niet gevonden".
- **Gevolg:** namen in de code, in de database en in de importer veranderen in latere delen (#2918, #2919).
- **Alternatieven:** overal "wedstrijdgegevens", ook in de naam van een link, en "Live bijhouden" (te lang voor een link);
  een vaste doorverwijzing van de oude adressen (alleen de redactie kent ze);
  de schermen op een ander adres zetten dan `/gegevens` (dan volgt het adres de titel niet).
