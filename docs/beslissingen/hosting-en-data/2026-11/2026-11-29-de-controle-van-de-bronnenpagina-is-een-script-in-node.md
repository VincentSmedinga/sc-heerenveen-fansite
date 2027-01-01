# De controle van de bronnenpagina is een script in Node

- **Datum:** 29 november 2026
- **Besluit:** de stap _Check the sources page on acceptance_ voert `apps/site/scripts/check-sources.js` uit, zonder dependencies.
  Het script start `curl` op de runner en `ssh` naar de host.
  - De regels voor veilig loggen staan op één plek, `apps/design-system-mcp/scripts/log-line.js`, ook voor de controles van ds.heerenveen.org.
    Daar staat nu ook het weghalen van de naam van het account.
  - Uit een pagina of melding gaan ook cookies.
    Na `Set-Cookie:`, `Cookie:` aan het begin van een regel en `document.cookie` valt de rest van de regel weg, tot de volgende tag.
    Van de headers toont de controle alleen `content-type`, `server` en het adres van een doorverwijzing.
  - Over SSH draaien twee opdrachten: een voor het adres van de runner en een met `curl`.
    Op de host komt daarvoor geen bestand of script.
  - `curl --include` zet de status en de headers voor de pagina, op de runner en op de host op dezelfde manier.
    De aanvraag zelf verandert daar niet van.
- **Waarom:** een test kan nu tonen dat de eisen gelijk bleven, dat het log de gegevens houdt en dat de host geen opdracht in het log kan zetten.
- **Alternatieven:** de shell in de workflow uitbreiden (dan test niets de lus of het veilig loggen); `log-line.js` naar `scripts/` in de hoofdmap verhuizen (netter voor twee apps, maar dan verandert ook de workflow die Storybook uitrolt).
- **Later:** zie _De controles melden zelf het adres van de runner, met gedeelde code_ (29 november 2026): de code die het adres vraagt en een opdracht op de host uitvoert, staat in `host-ssh.js`.
  De regels voor veilig loggen blijven in `log-line.js`.
- **Later:** zie _Bij de wachtpagina controleert de deploy vanaf de host_ (29 november 2026): bij de wachtpagina draait `curl` op de host vaker, tot de pagina slaagt of de tijd om is.
  De code die vanaf de host vraagt, staat in `apps/design-system-mcp/scripts/from-host.js`, en `curl` leest daar geen instellingenbestand (`--disable`).
- **Later:** sinds 1 januari 2027 vraagt de controle na de deploy van acceptatie `/gezondheid` in plaats van `/bronnen` (#302); zie _De controle van acceptatie vraagt de migraties en de bronnen op /gezondheid_.
