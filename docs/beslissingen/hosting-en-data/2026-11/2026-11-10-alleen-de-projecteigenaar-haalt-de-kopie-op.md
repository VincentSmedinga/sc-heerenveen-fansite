# Alleen de projecteigenaar haalt de kopie op

- **Datum:** 10 november 2026
- **Besluit:** `pnpm db:pull-acceptance` draait de projecteigenaar.
  Agents bevragen de kopie alleen, noemen haar leeftijd en vragen om een nieuwe als ze te oud is.
- **Waarom:** de opdracht gebruikt de SSH-sleutel van de host, en agents hebben geen toegang tot de host.
- **Alternatieven:** agents laten verversen; dat is sneller, maar geeft ze toegang tot de host.
