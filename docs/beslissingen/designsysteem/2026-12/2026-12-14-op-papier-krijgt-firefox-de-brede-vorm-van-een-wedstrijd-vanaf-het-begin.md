# Op papier krijgt Firefox de brede vorm van een wedstrijd vanaf het begin

- **Datum:** 14 december 2026
- **Besluit:** op papier van 40 rem of breder krijgt Firefox de brede vorm van een wedstrijd vanaf het begin (#2138).
  Het gaat om de kop, het veld, het verloop, de wissels en de vorige en volgende wedstrijd.
  De regels staan in `hf.print`, achter `@supports (-moz-appearance: none)`, dus alleen Firefox leest ze.
- **Waarom:** Firefox past een containerquery op papier wel toe, maar deelt de pagina daarna niet opnieuw in.
  Zonder kaart van een spel drukte Firefox 162 een wedstrijd af zonder namen en uitslag, met een rechtop veld.
  Met de brede vorm vanaf het begin hoeft Firefox niets opnieuw in te delen.
  Een mediaquery telt 40 rem in de tekstgrootte van de lezer, en op papier is de tekst 87,5 procent daarvan.
  Vanaf die grens is de plek voor de wedstrijd ten minste 40 rem breed.
- **Nadeel:** deze regels staan twee keer in de CSS, en een test houdt ze gelijk.
  Playwright drukt niet af in Firefox, dus alleen een controle met de hand ziet of het blijft werken.
  Op smaller papier, zoals A5, verandert er niets.
- **Alternatieven:** een onzichtbaar vakje op elke pagina (herstelt alleen de eerste twee afdrukken van een sessie); `container-type: normal` (dan komt de indeling van een telefoon op papier); de gewone regels en de containerquery omdraaien (dat verbouwt ook het scherm, en dan gaat A5 mis).
- **Later:** het verloop staat niet meer in deze kopie (14 december 2026, #2113).
  Firefox maakt er op papier geen container van, ook niet op smaller papier zoals A5, en zet de helften vanaf 40 rem met floats naast elkaar.
  Zie _In Firefox staan de helften van het verloop op papier met floats naast elkaar_.
- **Later:** 23 december 2026 (#2452): de kop is in Firefox op papier geen container meer, en staat daar op smal papier zoals A5 onder elkaar, terwijl de namen elders vanaf 19 rem links en rechts staan.
