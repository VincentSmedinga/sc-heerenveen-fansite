# Inloggen en uitloggen zijn meteen te zien op de accountknop

- **Datum:** 27 november 2026
- **Besluit:** een verandering tussen ingelogd en uitgelogd is meteen te zien, ook bij het laden van een pagina (#1710).
  De romp heeft per toestand een eigen sleutel in React, zodat er een nieuw element komt dat nergens vandaan beweegt.
- **Waarom:** beweging op elke pagina trekt de aandacht zonder reden.
  De server tekent altijd de uitgelogde knop, dus zonder dit zou de romp bij elke keer laden stijgen.
- **Alternatieven:** de romp bij elke keer laden laten stijgen; de overgang alleen op de toestanden onder de muis en bij focus zetten (dan schuift de romp niet terug als de muis weggaat).
