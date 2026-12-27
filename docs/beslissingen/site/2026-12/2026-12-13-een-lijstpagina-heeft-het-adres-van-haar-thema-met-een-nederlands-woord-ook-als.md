# Een lijstpagina heeft het adres van haar thema met één Nederlands woord, ook als ze alle seizoenen telt

- **Datum:** 13 december 2026
- **Besluit:** vier lijstpagina's verliezen "alle" uit hun adres (#2076): `/spelers/doelpunten/doelpuntenmakers`, `/spelers/doelpunten/hattricks`, `/spelers/doelpunten/matchwinnaars` en `/wedstrijden/rondom/scheidsrechters`.
  Dit vervangt voor deze vier pagina's "de themapagina van alle seizoenen" uit #2055.
  De themapagina's van alle seizoenen houden `/alle`.
- **Waarom:** het adres is korter en makkelijker te delen, en alle lijstpagina's volgen dan dezelfde regel.
  Je ziet aan het adres niet meer dat de lijst alle seizoenen telt.
  Komt er een lijst van alleen het lopende seizoen, dan heeft die een ander woord nodig.
  Een lijst van een eerder seizoen past nog wel, zoals `/spelers/doelpunten/2025-26/hattricks`.
- **Alternatieven:** "alle" houden; alleen de adressen onder Doelpunten korter maken.
- **Keuzes bij het bouwen** (13 december 2026):
  - `SiteNavigation` herkent de vier lijsten bij naam (`allSeasonsLists`), naast de themapagina's van alle seizoenen zelf.
    De oude regel voor elk adres onder `/alle` vervalt, want daar staat geen pagina meer.
  - Een vaste map naast `[seizoen]` is genoeg, ook in `app/@subnav`.
- **Later:** #2072 (13 december 2026) haalt `allSeasonsLists` uit `SiteNavigation`, met `allSeasonsPages`: de regel veranderde geen enkele link, want in het hoofdmenu staat geen themapagina.
  De balk onder het menu houdt "Alle seizoenen" zelf aan, via de routes in `app/@subnav`.
  De adressen blijven zoals hierboven.
- **Later:** zie _Een lange Uitslagen geteld linkt naar een pagina met alle uitslagen_ (25 december 2026, #2615): `/wedstrijden/resultaten/alle/uitslagen` houdt "alle", want de kaart met alle uitslagen van dit seizoen staat ook op Resultaten.
- **Later:** zie _Meerdere doelpunten en Strafschopnemers zijn twee kaarten_ (27 december 2026, `2026-12-27-meerdere-doelpunten-en-strafschopnemers-zijn-twee-kaarten.md`).
