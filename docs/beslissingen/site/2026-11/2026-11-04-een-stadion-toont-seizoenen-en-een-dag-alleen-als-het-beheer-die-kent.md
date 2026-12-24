# Een stadion toont seizoenen, en een dag alleen als het beheer die kent

- **Datum:** 4 november 2026
- **Besluit:** de periodes op de kaart Stadion zijn seizoenen (#695): "t/m 2018/19" voor de eerste naam, "2019/20" of "2019/20 t/m 2021/22" voor een naam in het midden, en "vanaf 2020/21" voor de laatste.
  Bij één naam staat geen periode.
  Een naam die na een andere terugkomt (A, B, A) blijft drie regels.
  Een exacte dag midden in een seizoen komt alleen uit het beheer (#694), want onze wedstrijden zeggen niets over de dag dat de naam veranderde.
  - **De vorm:** `stadiumsOf` geeft per naam `firstSeason` en `lastSeason` (het seizoen van de wedstrijd), niet meer de dagen, en `stadiumPeriods` in `src/match-format.ts` maakt daar de tekst van.
    De kaart krijgt de tekst per regel, dus een exacte dag kan er later in zonder dat de kaart opnieuw wordt gebouwd.
  - **De breedte:** de kolom met de periode van `ShortStaff` is breder (9,5 in plaats van 8,5 rem), zodat "2019/20 t/m 2021/22" erin past en de namen van alle regels op dezelfde plaats beginnen.
    Hoofdtrainers krijgt dezelfde bredere kolom.
- **Waarom:** een stadion krijgt meestal een nieuwe naam met een nieuw seizoen, en we bezoeken een club maar één keer per seizoen.
  Een dag van een wedstrijd leest als de dag van de wijziging en is dat niet.
- **Alternatieven:** de dagen laten staan met het seizoen erachter (meer ruis, en de zin over de dagen blijft nodig).
- **Later:** zie _De pagina van een club toont de namen van zijn stadion en heeft een zijkolom_ (1 november 2026): de perioden zijn seizoenen, en de dagen en de regel onder de lijst zijn weg.
- **Later:** zie _Een naam begint met een seizoen of met een dag, en de volgende bepaalt waar hij eindigt_ (4 november 2026): de exacte dag komt uit het beheer (#694), met `ownStadiumPeriods` in `src/match-format.ts`, en de kaart krijgt de tekst per regel, zoals hier bedoeld.
