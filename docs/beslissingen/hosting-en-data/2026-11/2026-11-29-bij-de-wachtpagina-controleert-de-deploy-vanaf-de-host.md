# Bij de wachtpagina controleert de deploy vanaf de host

- **Datum:** 29 november 2026
- **Besluit:** krijgt de runner de wachtpagina, dan voert de deploy dezelfde controle uit vanaf de host.
  Slaagt die, dan is de run groen met een waarschuwing.
  - De controle vraagt eerst vanaf de runner, met dezelfde eisen en even lang als eerder.
  - Vanaf de host vraagt ze met `curl` over SSH hetzelfde adres, met dezelfde eisen en voor `/mcp` dezelfde aanroepen.
    Ze controleert het certificaat, volgt geen doorverwijzing en heeft opnieuw dezelfde tijd.
  - Een antwoord vanaf de host telt alleen als `curl` en `ssh` zonder fout eindigen.
  - `curl` leest op de host geen instellingenbestand (`--disable`).
    Zo kan zo'n bestand het certificaat niet overslaan of een doorverwijzing volgen.
  - Bij Storybook geldt dit per bestand: elk bestand vraagt de controle eerst vanaf de runner, en elk geeft een eigen waarschuwing.
  - De code staat in `apps/design-system-mcp/scripts/from-host.js`, ook voor acceptatie.
- **Antwoord van mijn.host** (29 november 2026, samengevat in #1733):
  - De pagina komt van Imunify360 WebShield.
    Die toont een controle in JavaScript als verkeer geautomatiseerd of verdacht lijkt.
  - Op gedeelde hosting kan mijn.host haar niet uitzetten, ook niet voor één domein, subdomein of pad.
  - Adressen toelaten kan ook niet, en de adressen van de runners wisselen bovendien steeds.
  - mijn.host raadt aan de User-Agent van een gewone browser mee te sturen en de aanvragen te spreiden.
    Voor controles zonder tussenpagina noemen ze een VPS.
- **Waarom:** mijn.host kan de pagina niet uitzetten.
  Vanaf de host toetsen we nog steeds de bestanden, de webserver en de app, en de meeste runs toetsen ook de weg van buiten.
  De aanvraag komt van onze eigen server, over onze eigen toegang, en doet zich niet voor als iets anders.
- **Nadeel:** in zo'n run toetst niemand de site van buiten.
  Een storing die alleen van buiten te zien is, bijvoorbeeld in de DNS of de firewall, merkt die run niet.
- **Alternatieven:** altijd vanaf de host controleren (dan toetst geen enkele deploy de weg van buiten); rood laten en met de hand opnieuw starten (dat was op 29 november te vaak nodig); een VPS (kosten en onderhoud); de User-Agent van een browser meesturen (een vermomming, en bij Lighthouse hielp die niet); een eigen User-Agent (waarschijnlijk zonder effect).
