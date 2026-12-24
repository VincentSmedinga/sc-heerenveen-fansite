# Alleen de wachtpagina leidt naar de host

- **Datum:** 29 november 2026
- **Besluit:** alleen als de runner de wachtpagina krijgt, gaat de controle via de host.
  Bij `/mcp` mag een `GET` op `index.json` dat aantonen.
  - Het gaat om het laatste antwoord, als de tijd om is.
    Krijgt een latere poging geen antwoord, dan blijft het antwoord daarvoor het laatste.
  - Bij `/mcp` volgt de `GET` alleen als het laatste antwoord geen `200` is.
  - Elk ander fout antwoord, en geen enkel antwoord, maakt de run rood.
- **Waarom:** elk ander antwoord kan een echte fout zijn.
  Op een geweigerde `POST` antwoordt de beveiliging mogelijk anders dan met de wachtpagina.
- **Alternatieven:** na elke fout vanaf de host controleren; voor `/mcp` alleen op de wachtpagina letten; alleen de allerlaatste poging laten tellen (dan maakt één verbroken verbinding na de wachtpagina de run rood).
