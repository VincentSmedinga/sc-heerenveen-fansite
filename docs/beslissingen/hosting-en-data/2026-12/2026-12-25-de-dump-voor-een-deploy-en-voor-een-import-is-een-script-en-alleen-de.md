# De dump voor een deploy en voor een import is één script, en alleen de deploy slaat over en probeert opnieuw

- **Datum:** 25 december 2026
- **Besluit:** de deploys en de workflows die gegevens veranderen, maken de dump met `scripts/back-up-host.sh`.
  - Alleen de deploys slaan de dump over, en alleen als er in de map van de app geen `packages/db/drizzle` en geen `backup.mjs` staat.
  - Alleen de deploys proberen een mislukte verbinding opnieuw, tot 15 minuten.
    Daarom stopt de taak van een deploy na 75 minuten en niet na 60.
- **Waarom:** een script is zonder de host te testen.
  De deploys draaien vanzelf, en de runner bereikt de host soms minuten niet.
  Met twee kenmerken van een versie blijft de run rood als er maar een van beide ontbreekt.
- **Nadeel:** de importworkflows halen nu eerst de repository op.
  Een verbinding die tijdens een dump wegvalt, kan een dump extra opleveren.
- **Alternatieven:** een eigen samengestelde actie, binnen de actie van de deploy genest; de opdracht in elke workflow herhalen.
- **Later:** zie _Een deploy kopieert naar een aparte map en wisselt die in één opdracht om_: staat er na een afgebroken wissel geen versie in de map van de app, dan maakt de vorige map de dump van de deploy.
  De taak stopt na 90 minuten.
