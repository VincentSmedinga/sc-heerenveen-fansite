# Eerst allebei kopiëren, dan controleren

- **Datum:** 29 november 2026
- **Besluit:** de workflow kopieert Storybook en de MCP-server voordat ze een van beide controleert.
  Mislukt een kopie, dan stopt de run.
  Faalt de controle van Storybook, dan draait die van de MCP-server toch.
- **Waarom:** een wachtpagina bij de eerste controle houdt de nieuwe MCP-server niet meer tegen.
  De run blijft rood.
- **Nadeel:** een kapotte kopie van Storybook houdt de nieuwe MCP-server niet meer van de host.
  De build toetst de server wel tegen diezelfde Storybook, voordat de workflow iets kopieert.
- **Alternatieven:** de volgorde laten en wachten op de volgende groene run.
- **Later:** zie _Bij de wachtpagina controleert de deploy vanaf de host_ (29 november 2026): krijgt de runner de wachtpagina en slaagt de controle vanaf de host, dan is de run groen.
