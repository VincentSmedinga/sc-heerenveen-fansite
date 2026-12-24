# Button heeft een verplicht `type`, Input een lijst van soorten

- **Datum:** 23 oktober 2026
- **Besluit:** `Button` heeft een verplichte prop `type` (`submit`, `button` of `reset`).
  `Input` heeft een `type` uit een vaste lijst, zoals `email` en `url`; een ander type, zoals `checkbox`, laten de types niet toe.
- **Waarom:** een knop in een formulier verstuurt het formulier als je niets zegt, en dat gaat een keer mis.
  Een vinkje, een keuzerondje en een bestandsveld krijgen een eigen component, met hun eigen label en hulptekst; `Input` is alleen voor tekst.
- **Alternatieven:** `submit` als standaard; of elk type van HTML toestaan.
