# De limiet is tien berichten per uur in het geheugen van de server

- **Datum:** 24 oktober 2026
- **Besluit:** `createLimit` (`apps/site/src/rate-limit.ts`) onthoudt de tijden van de laatste berichten, voor het hele formulier samen.
  Een bericht met fouten, een robot en een geweigerde poging tellen niet mee; een bericht dat wel wordt verstuurd, ook als de mail mislukt, telt wel.
  De limiet begint opnieuw als de server herstart.
- **Waarom:** de eis is een bescherming tegen een stortvloed, geen exacte telling.
  Een bezoeker die een typefout herstelt, hoort niet tegen de limiet aan te lopen.
  Op gedeelde hosting kan er meer dan één proces zijn, dan telt elk proces apart; dat is hier acceptabel, omdat het alleen een bovengrens per proces is.
- **Alternatieven:** de tijden in de database of in een bestand (bewaart gegevens, voor weinig winst).
