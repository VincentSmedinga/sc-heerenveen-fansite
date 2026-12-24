# Een afgeleide formatie wordt als zodanig getoond

- **Datum:** 8 november 2026
- **Besluit:** onder het veld van de wedstrijdpagina staat één zin: "De formatie is afgeleid uit de linie van de spelers en kan afwijken van wat er is gespeeld."
  Ze staat er voor een verslag met de bron `Oude fansite` (`oldSiteReportSource` in `@fansite/db/schema`) zonder `saved_by` met een formatie voor onze ploeg, en voor geen enkel ander verslag.
  `matchPageDataOf` zet daarvoor `formationOursDerived`; de voorvertoning in het beheer zet het onwaar.
  De zin is een gewone alinea (`Text`) in de leesvolgorde direct na het veld en de uitleg van de merken, en vóór de wissels en de lijst.
  Zodra de redactie het verslag opslaat, zet `saved_by` de formatie op eigen gezag en verdwijnt de zin.
  Een verslag dat de redactie opslaat zonder iets te veranderen, krijgt geen `saved_by` (de opslag ziet geen verschil), dus de zin blijft staan tot er iets verandert.
- **Waarom:** de linie is een eigenschap van de loopbaan van de speler en geen positie in die wedstrijd, dus de formatie kan afwijken.
  We laten geen gok als feit zien (zie _De formatie van onze ploeg wordt afgeleid uit de linie van de oude fansite, alleen als de volgorde en de lijnen het eens zijn_ in `importer/`).
  De bron en `saved_by` zijn er al, dus er komt geen kolom bij.
- **Alternatieven:** tonen als een echte formatie (eenvoudiger, maar een afgeleide waarde als feit); een kolom `formation_derived` (een tweede waarheid naast `saved_by`).
- **Later:** zie _De opstelling als lijst staat er alleen voor een team dat niet op het veld staat_ in `designsysteem/` (30 november 2026): de lijst is er alleen nog voor een team dat niet op het veld staat.
  De zin blijft direct na de uitleg van de merken, boven die lijst en de wissels, zodat hij niet over de tegenstander lijkt te gaan.
  `MatchPitch` heeft daarvoor de eigenschap `note`.
