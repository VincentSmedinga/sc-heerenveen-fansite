# Een deploy probeert een verbinding met de host zelf opnieuw

- **Datum:** 20 december 2026
- **Besluit:** elke stap in `acceptance.yml` en `storybook.yml` die iets op de host zet, krijgt hoogstens drie pogingen met 60 seconden ertussen, en een poging om te verbinden stopt na 30 seconden (`ConnectTimeout`, #2263).
  De pogingen staan op één plek, `scripts/retry.sh`.
  Het script probeert na elke fout opnieuw, niet alleen na een fout van het netwerk.
  Het mag alleen om een opdracht staan die zonder schade twee keer kan draaien, zoals `rsync` en `touch tmp/restart.txt`.
- **Waarom:** van 4 tot en met 20 december 2026 mislukte de kopie van de site tien keer op het netwerk, en iemand startte de run met de hand opnieuw.
  Een nieuwe run bouwt alles opnieuw, terwijl alleen de verbinding mislukte.
  De foutcodes van `rsync` en `ssh` zeggen niet betrouwbaar of het netwerk de oorzaak was, en een andere fout kost zo alleen twee minuten extra.
- **Nadeel:** niet bewezen is dat een nieuwe poging vanaf dezelfde runner slaagt.
  Blijkt dezelfde runner de host niet te bereiken, dan kijken we opnieuw.
- **Alternatieven:** alleen de optie `ConnectionAttempts` van `ssh` (de pogingen volgen elkaar na een seconde op, en een verbroken verbinding valt erbuiten); de hele run automatisch opnieuw starten (een andere runner, maar een extra workflow met meer rechten); een actie van derden (een dependency voor een paar regels shell).
- **Later:** 21 december 2026 (#2287): drie pogingen in drie minuten haalden een storing van de host van ongeveer vijf minuten niet, en twee deploys mislukten daardoor.
  `scripts/retry.sh` probeert nu om de 30 seconden opnieuw tot 15 minuten na de eerste poging, per stap, en de deploy-taken van `acceptance.yml` en `storybook.yml` stoppen na 60 minuten (`timeout-minutes`).
  Waarom 15 minuten: drie keer de langste storing die we zagen; een tijdsgrens blijft kloppen als een poging zelf lang duurt.
  Waarom 60 minuten: drie stappen van hoogstens 15 minuten en ongeveer tien minuten gewoon werk is 55, dus de grens van het script komt altijd vóór de time-out van de taak, en een vastgelopen taak houdt de wachtrij niet urenlang vast.
  De pauze en de duur staan in `RETRY_PAUSE` en `RETRY_DEADLINE`, die alleen de tests zetten.
  Alternatieven: 10 minuten (minder ruimte bij een langere storing); één tijdsgrens voor de hele taak (een lange storing bij de kopie laat dan geen tijd voor de herstart).
- **Later:** zie _De deploys van acceptatie en productie delen hun stappen in een eigen actie_: de drie stappen van de site staan in `.github/actions/deploy`, en de pogingen blijven zoals ze zijn.
- **Later:** sinds 25 december 2026 (#1981) is er een vierde stap die opnieuw probeert: de controle of de importer kan mailen, tot 5 minuten.
  Met drie keer 15 minuten en ongeveer tien minuten gewoon werk blijft dat binnen de 60 minuten.
- **Later:** sinds 25 december 2026 (#347) maakt elke deploy van de site eerst een dump, en die probeert een mislukte verbinding ook opnieuw, tot 15 minuten.
  De taken van `acceptance.yml` en `production.yml` stoppen daarom na 75 minuten; die van `storybook.yml` blijft 60.
  Zie _De dump voor een deploy en voor een import is één script, en alleen de deploy slaat over en probeert opnieuw_.
- **Later:** zie _Een deploy kopieert naar een aparte map en wisselt die in één opdracht om_: de herstart is nu de wissel van de mappen, en die mag ook twee keer draaien.
  De pogingen blijven zoals ze zijn, en de taken van `acceptance.yml` en `production.yml` stoppen na 90 minuten.
