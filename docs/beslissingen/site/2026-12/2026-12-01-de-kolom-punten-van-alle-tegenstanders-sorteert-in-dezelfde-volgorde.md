# De kolom Punten van Alle tegenstanders sorteert in dezelfde volgorde

- **Datum:** 1 december 2026
- **Besluit:** sorteren op de punten zet clubs met evenveel punten in de volgorde van de kaarten, en van laag naar hoog andersom (#1849).
  - Clubs die dan nog gelijk staan, blijven in beide richtingen van A tot Z.
  - De cel toont alleen de punten.
    `pointsSortValues` geeft elke club een rangnummer als sorteerwaarde, zodat de tabel van het designsysteem niet verandert.
  - De lijst begint van A tot Z, en de andere kolommen sorteren zoals eerder.
- **Waarom:** de lijst en de kaarten ernaast moeten bij gelijke punten hetzelfde zeggen.
- **Nadeel:** een club tegen wie we nog niet speelden, heeft geen verliespunten en staat dus boven de clubs met 0 punten uit gespeelde wedstrijden.
- **Alternatieven:** alleen de kaarten veranderen; de lijst meteen in deze volgorde tonen (ze is dan niet meer van A tot Z).
