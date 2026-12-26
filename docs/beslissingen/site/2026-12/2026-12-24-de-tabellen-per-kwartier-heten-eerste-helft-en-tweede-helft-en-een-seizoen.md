# De tabellen per kwartier heten "Eerste helft" en "Tweede helft", en een seizoen zonder wedstrijd heeft geen balk

- **Datum:** 24 december 2026
- **Besluit:** vier kleine wensen (#2498).
  - **Kwartieren:** "Doelpunten per kwartier" en "Wanneer hij scoort" hebben elk een tabel per helft, met de legenda één keer eronder.
    De kop van de eerste kolom is "Eerste helft" of "Tweede helft" in plaats van "Kwartier" (`quarter-halves.ts`), en het bijschrift noemt de helft en de minuten.
  - **De nul per seizoen:** een seizoen waarin de doelman niet speelde, heeft geen balk.
    "Per seizoen" houdt alle seizoenen.
  - **Cijfers:** de kaart op de pagina van een wedstrijd heeft geen zin meer onder haar kop.
  - **Opruimen:** `listSeasonPlayerStats` in `packages/db` is weg.
- **Waarom:** de kop zegt meer dan "Kwartier" en de tabel wordt half zo lang.
  "0 / 0" met een lege balk zegt niets.
- **Alternatieven:** "Kwartier" houden; de kop van de helft boven de tabel zetten; het seizoen met 0 wedstrijden tonen als "niet gespeeld".
- **Later:** sinds 25 december 2026 toont De nul per seizoen ook een seizoen waarin de doelman niet speelde, met 0 (#2608).
- **Later:** zie _Doelpunten per kwartier toont voor en tegen als staven naast elkaar_ (25 december 2026).
  Die kaart heeft de legenda nu boven de grafiek, en niet meer onder de tabellen.
