# Een naam van een stadion is niet uniek, en een wedstrijd wordt gekoppeld met naam, dag en thuisclub

- **Datum:** 16 november 2026
- **Besluit:** twee stadions kunnen dezelfde naam hebben gehad, op andere perioden.
  Een wedstrijd met alleen een naam in de bron wordt aan een stadion gekoppeld met de naam, de dag van de wedstrijd en de thuisclub samen (`findStadium` in `@fansite/db/stadiums`).
  Geeft dat geen zekere uitkomst, dan blijft de wedstrijd zonder stadion en staat hij op de pagina Kwaliteit van het beheer: de kolom Gegevens telt hem als een gat naast een ontbrekende stadionnaam.
  Een kolom van zichzelf paste niet: met acht kolommen is de tabel op een telefoon van 320 pixels 18 pixels te breed.
- **Waarom:** "Abe Lenstra Stadion" op een wedstrijd van 1992 is een ander veld dan in 1996.
- **Alternatieven:** koppelen op de naam alleen, wat het oude en het nieuwe veld door elkaar haalt.
- **De regel:** de kandidaten zijn de stadions die de naam op die dag al hadden gehad.
  Een naam telt dus ook na een hernoeming, want de bron schrijft soms de oude naam.
  Is er één kandidaat, dan is dat het stadion; zijn er meer, dan beslist het veld dat de thuisclub op die dag gebruikte, als dat een van hen is; anders is de wedstrijd niet zeker.
  Hoofdletters, spaties, accenten en leestekens tellen niet mee: `Koning Willem II-stadion` en `Koning Willem II Stadion` zijn één naam.
- **Later:** de wedstrijd zonder stadion telt sinds #1307 niet meer mee in de kolom Gegevens, maar heeft de kolom Stadion naast Gegevens; het besluit en de telefoon staan in _Een wedstrijd zonder stadion staat in een kolom van zichzelf, en Stadions krijgt een lijst van wat ontbreekt_ in `site/` (16 november 2026).
