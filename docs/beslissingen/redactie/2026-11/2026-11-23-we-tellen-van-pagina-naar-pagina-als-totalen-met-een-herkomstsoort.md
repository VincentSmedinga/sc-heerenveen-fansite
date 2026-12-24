# We tellen van pagina naar pagina als totalen, met een herkomstsoort

- **Datum:** 23 november 2026
- **Besluit:** de site telt per dag hoe vaak een pagina is bekeken na een andere pagina van de site, of na een herkomst van buiten (`direct`, `forum`, `zoekmachine`, `sociaal`, `overig`).
  Het is een teller zonder bezoeker erbij, in de tabel `page_transitions` (migratie `0114_add_visit_sources_and_browsers`) met `day`, `source`, `path` en `views`.
  Een herlaadactie (herkomst en pagina zijn hetzelfde pad) telt niet als stap.
- **Waarom:** het antwoord op "hoe lopen mensen door de site" heeft totalen nodig, geen route per bezoek.
  Een route per bezoek zou een kort profiel van die bezoeker zijn, en dat willen we niet.
  Het adres van een andere site bewaren we niet, alleen de soort.
- **Alternatieven:** een route per bezoek (A → B → C), wat een profiel van een dag zou bewaren; Matomo met de gegevens per bezoek (zie hieronder); het adres van de verwijzer bewaren (laat zien welke persoon of pagina iemand las).
- **Let op:** de `Referer` is niet altijd aanwezig, en `direct` omvat dus ook bezoekers van wie de browser of een app hem weglaat.
  De lijst met hosts per soort staat op één plek, in `apps/site/src/visit-origins.ts`.
- **Later:** sinds 22 december 2026 telt de site niet meer zelf (zie _De site telt zelf geen bezoeken meer_ in `redactie/`): de tabel `page_transitions` is weg.
