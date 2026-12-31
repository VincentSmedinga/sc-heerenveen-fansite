# De bewaking kijkt van buitenaf naar een woord op de pagina, en de host meet zelf hoe vol hij is

- **Datum:** 31 december 2026
- **Besluit:** UptimeRobot controleert op `/` en `/bronnen` of een woord uit de inhoud er staat, en niet alleen de statuscode.
  Een cronjob draait om de tien minuten `watch-host.mjs`.
  - Het geheugen is de som van de `Pss` van de processen van het account, tegen 4 GB.
  - De opslag komt uit `quota`, en anders uit `du` van de thuismap tegen 10 GB.
  - Boven 80% mailt hij `ALERT_MAIL_TO`, hoogstens één keer per dag per onderwerp.
  - Lukt het meten niet, dan mailt hij dat ook.
- **Waarom:** onze foutpagina antwoordt met 200, dus een controle op de statuscode merkt een kapotte database niet.
  Een gebruiker op de host kan de grenzen van CloudLinux en DirectAdmin niet uitlezen.
  `Pss` telt gedeeld geheugen één keer, en de resident grootte niet.
- **Nadeel:** de dienst haalt de hele pagina op.
  Verandert een van de twee woorden op de site, dan meldt de dienst een fout tot iemand de controle aanpast.
  `du` telt de databases niet mee.
- **Alternatieven:** een controle op de statuscode (mist een kapotte database);
  een eigen adres dat de database toetst (meer code en een adres erbij);
  de API van DirectAdmin (vraagt een sleutel op de host);
  de mail van het beheer van de database zetten (werkt niet als de database stuk is).
- **Later:** de bewaking rekent met 3 GB geheugen, de grens die DirectAdmin toont.
  De rest van dit besluit blijft gelden.
- **Later:** zie _Een test bewaakt de twee woorden waarop de controle van buitenaf zoekt_.
