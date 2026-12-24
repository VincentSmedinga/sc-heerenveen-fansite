# Eén onderdeel `MatchIcon` tekent de pictogrammen van wedstrijden en tabellen

- **Datum:** 29 november 2026
- **Besluit:** `MatchEventIcon` en `TableColumnIcon` zijn één onderdeel, `MatchIcon`, met één naam en één tekening per betekenis (#1722).
  `Icon` blijft apart.
  - De namen zijn camelCase.
    De sleutels en woorden van `tableColumns` blijven; `goals`, `yellow`, `red`, `substituted` en `substitutedOff` wijzen naar `goal`, `yellowCard`, `redCard`, `in` en `out`.
  - De soorten van de gebeurtenissen in `MatchTimeline` en `PitchPlayer`, zoals `own-goal` en `yellow-card`, zijn gegevens en veranderen niet.
    Die onderdelen kiezen er de naam van het pictogram bij.
- **Waarom:** beide deelden al de draaiing, de maat in `em` en de kleuren, en vijf tekeningen stonden dubbel.
  Zo is een doelpunt in een kolomkop vanzelf hetzelfde als in een wedstrijd.
- **Alternatieven:** `StatIcon` of `FootballIcon` als naam; de namen van de kolommen ook voor de gebeurtenissen; beide namen houden; de twee onderdelen laten bestaan en alleen de tekeningen delen.
