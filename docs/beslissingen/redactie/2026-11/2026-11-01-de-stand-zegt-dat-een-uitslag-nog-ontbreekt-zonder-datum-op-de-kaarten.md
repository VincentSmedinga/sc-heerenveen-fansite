# De Stand zegt dat een uitslag nog ontbreekt, zonder datum op de kaarten

- **Datum:** 1 november 2026
- **Besluit:** de kaart Stand op de homepage en op Wedstrijden toont onder de tabel "Gegevens nog niet bijgewerkt" (#542), in `Text appearance="meta"` en in hetzelfde rood als "Gegevens nog niet beschikbaar" bij een wedstrijd (het token `--hf-colour-text-missing`, de projecteigenaar vroeg erom op 1 november 2026), boven de link, zodra een wedstrijd van het lopende seizoen geen uitslag heeft twee uur na de aanvang.
  Dezelfde grens als de zin "Gegevens nog niet beschikbaar" bij een wedstrijd: `standingsLag` in `src/matches.ts` roept `lacksResult` aan, dus er is geen tweede kopie van de twee uur.
  Een Eindstand krijgt de regel niet, ook niet met wedstrijden zonder uitslag (de projecteigenaar koos dit op 1 november 2026), een kaart zonder tabel ook niet, en de afbeelding van de kaart laat de regel weg (`data-hf-card-share-skip`).
  De regel verdwijnt zodra de uitslag er is.
- **Waarom:** een datum op elke kaart ("Laatst gewijzigd", #517) wijst te veel op gegevens die achterlopen, en geen aanduiding betekent dat het waarschijnlijk klopt.
  De regel staat er alleen als het nodig is.
  Een wedstrijd zonder uitslag zegt dat zelf al, maar de Stand staat op een andere plek, en een tabel die achterloopt moet dat zeggen.
  De afbeelding is een momentopname met de dag van het maken, en de regel is een tijdelijke staat.
- **Alternatieven:** een datum op elke kaart (#517, gesloten: te veel nadruk op wat achterloopt); dezelfde zin als bij een wedstrijd (bij een wedstrijd ontbreekt de uitslag, bij de Stand loopt de tabel achter); de regel ook bij een Eindstand (die verandert niet meer en de wedstrijden zeggen het zelf); een tweede grens voor de Stand (zou uit elkaar kunnen lopen).
