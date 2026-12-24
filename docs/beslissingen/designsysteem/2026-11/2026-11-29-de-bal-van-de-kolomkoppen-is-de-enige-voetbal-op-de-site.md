# De bal van de kolomkoppen is de enige voetbal op de site

- **Datum:** 29 november 2026
- **Besluit:** elke voetbal gebruikt de tekening van de kolomkop Doelpunten, uit één component, `Football` (#1720).
  De namen `goal`, `own-goal` en `ball` blijven; alleen de tekeningen veranderen.
  - `Football` is een intern onderdeel, zoals het blad `Pompebled`: het staat in een svg van `TableColumnIcon`, `MatchEventIcon` of `Icon` en wordt niet uit het pakket geëxporteerd.
  - De rand, vijfhoeken en naden hebben de kleur van `--hf-football-colour`, en zonder die eigenschap die van een kop.
- **Waarom:** meer tekeningen van hetzelfde ding naast elkaar zien er niet uit als één site.
- **Alternatieven:** de bal van de gebeurtenissen kiezen; de oude tekeningen naast de nieuwe bewaren.
- **Later:** zie _Eén onderdeel `MatchIcon` tekent de pictogrammen van wedstrijden en tabellen_ (29 november 2026): `Football` staat nu in `MatchIcon` en `Icon`.
