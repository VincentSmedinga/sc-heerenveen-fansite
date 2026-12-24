# Korte paren staan ook op een telefoon naast elkaar

- **Datum:** 30 november 2026
- **Besluit:** `DescriptionList` krijgt de eigenschap `short` voor een paar korte namen met korte waarden, zoals twee cijfers (#1764).
  De kolommen zijn dan minstens 6 rem breed in plaats van 8 rem, en nooit breder dan de lijst.
  De kaart Strafschoppen gebruikt haar: de twee cijfers staan ook op 320 pixels naast elkaar, en met grotere tekst onder elkaar.
  Met `stacked` doet de eigenschap niets.
- **Waarom:** twee kolommen van 8 rem passen niet in een kaart op 320 pixels.
- **Alternatieven:** elke lijst smallere kolommen geven (de kop van een wedstrijd en andere lijsten veranderen dan ook); een eigen opmaak op de kaart Strafschoppen (de site heeft geen eigen CSS).
