# `/podcasts` is één lijst met een filter, en de URL's hebben een slug

- **Datum:** 24 oktober 2026
- **Besluit:** `/podcasts` toont alle afleveringen met 25 per pagina, en een filter per podcast via `?podcast=<slug>`.
  De slug staat in een kolom van `sources`, zodat het adres niet verandert als de naam verandert.
- **Waarom:** met twee podcasts is een pagina per podcast overbodig, en een filter past bij het filter per bron van het nieuwsarchief.
  Een adres als `/podcasts?podcast=omroep-abe` blijft werken als we de naam van de podcast aanpassen of er een podcast bijkomt.
  Een pagina die buiten het bereik valt, geeft 404 en niet een lege lijst.
- **Alternatieven:** een pagina per podcast, `/podcasts/omroep-abe`.
  Of de slug uit de naam afleiden in de code; dan verandert het adres mee met de naam.
- **Later:** zie _Op `/podcasts` kies je podcasts met selectievakjes in een fieldset_: het filter per podcast is een groep selectievakjes met een knop "Toon", en `?podcast=<slug>` mag vaker voorkomen.
  Zonder `podcast` zijn het alle podcasts.
- **Later:** zie _De site heeft vier onderdelen: Nieuws, Wedstrijden, Statistieken en Forum_ (31 oktober 2026): de pagina staat op `/nieuws/podcasts`, met dezelfde parameters (`?podcast=<slug>` en `?pagina=N`).
  `/podcasts` vervalt zonder omleiding.
