# De kaart Wedstrijden op home toont de wedstrijden zoals de pagina Wedstrijden

- **Datum:** 17 november 2026
- **Besluit:** de vorige wedstrijd op home ziet eruit als de bovenste regel van Uitslagen op de pagina Wedstrijden, en de volgende wedstrijd als de bovenste regel van Programma (#1352).
  Dat betekent dezelfde link (naar de pagina van de wedstrijd, of naar de Voorbeschouwing), dezelfde kleine regels en dezelfde weergave van een wedstrijd die live is, uitgesteld of afgelast.
  `MatchLines` tekent ze op beide plaatsen en kiest zelf per wedstrijd of de regel stadion, toeschouwers en scheidsrechter krijgt: een wedstrijd die nog niet is begonnen wel, een die is begonnen niet.
  De competitie op de regel is het enige wat per plek verschilt: de kaart op home houdt haar bij beide wedstrijden, want daar staat geen kop per competitie.
- **Besluit:** de kaart op home houdt haar vorm: het zachte vlak, de kop "Wedstrijden", één lijst met eerst de vorige en dan de volgende wedstrijd, en de link "Alle wedstrijden".
- **Besluit:** de vorige ontmoeting en de vorm van de tegenstander onder de volgende wedstrijd vervallen op home, met `NextMatchExtra`, `getUpcomingDetails` en `findPreviousMeeting` (`@fansite/db/queries`), die er alleen voor waren.
  De kaart Stand noemt het archief van de oude fansite dan niet meer in zijn bronvermelding: dat kwam alleen van de vorige ontmoeting.
  `formOf` en `meetingScoreOf` blijven, want de Voorbeschouwing gebruikt ze.
- **Waarom:** dezelfde wedstrijd zag er op home anders uit dan op de pagina, en de regel met de clubs was op home geen link naar een verslag.
  De pagina is de maat, en één functie voorkomt dat ze weer uit elkaar groeien.
- **Alternatieven:** de vorige ontmoeting en de vorm op home houden, of ook aan Programma toevoegen; alleen de gegevens gelijk doorgeven, zonder gedeelde functie; ook de kaart wit maken.
- **Later:** vervangt de regels van _De kaart Wedstrijden op home toont de vorige ontmoeting, de vorm van de tegenstander en de scheidsrechter_ (9 november 2026).
