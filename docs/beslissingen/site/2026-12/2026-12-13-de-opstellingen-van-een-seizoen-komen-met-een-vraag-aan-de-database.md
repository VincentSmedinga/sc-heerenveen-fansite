# De opstellingen van een seizoen komen met één vraag aan de database

- **Datum:** 13 december 2026
- **Besluit:** `readSeasonLineUps` leest met één vraag alle gespeelde wedstrijden van een seizoen, onze basisspelers en hun namen met de naamgenoten.
  De namen worden opgebouwd met dezelfde functie als op de pagina van een wedstrijd.
  De site bewaart de uitkomst 5 minuten per seizoen en telt per gekozen competitie in het geheugen.
- **Waarom:** het issue vraagt één vraag per seizoen, en de schakelaar kost zo niets extra.
  Naamgenoten krijgen dezelfde toevoeging als op de pagina van een wedstrijd, zoals "J.".
  De vraag geeft een speler een rij voor elk seizoen van elke naamgenoot, dus een paar duizend rijen per seizoen.
- **Alternatieven:** de namen met twee extra vragen lezen, zoals de pagina van een wedstrijd (dat was eenvoudiger, maar zijn er drie); in SQL tellen (de regels voor gelijke aantallen en formaties staan dan niet in tests zonder database); een vraag per competitie.
