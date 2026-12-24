# De play-offs voor de Europa League zijn een eigen competitie, naast die voor de Conference League

- **Datum:** 3 november 2026
- **Besluit:** wedstrijden uit de play-offs voor de Europa League (2010/11 tot en met 2019/20) krijgen de competitie `Play-offs Europa League`, en die van de Conference League houden `Play-offs Conference League` (#672).
  Beide tellen alleen onder "Alle wedstrijden".
  - **De pagina:** dezelfde als bij de Conference League, `Play-offs Nederlands voetbal <jaar>` met het jaar waarin het seizoen eindigt.
    De import leest de wedstrijden van sc Heerenveen onder de kop `Play-offs voor de UEFA Europa League`, voor elk seizoen vanaf 2010/11.
    De kop zegt de competitie: onder `Play-offs voor de UEFA Conference League` is het `Play-offs Conference League`.
    Een pagina met geen van beide koppen blijft een fout.
  - **De competitie:** `Play-offs Europa League` in `matches.competition` en `match_changes.competition`, met een migratie (`0035_add_europa_league_playoffs`).
    De CHECK-constraint voor verlenging (`matches_extra_time_only_in_played_knockout`) laat de nieuwe waarde toe, en een test in `packages/db` laat dat zien.
    **Later:** zie _De wedstrijden van de oude fansite komen in `matches`, met een eigen bron, zes nieuwe competities en een tabel voor de statistieken_ in `hosting-en-data/` (7 november 2026): de check laat verlenging toe bij elke competitie behalve `Eredivisie` en `Eerste divisie`, dus een nieuwe waarde hoeft niet meer in de lijst.
    `player_season_stats` houdt zijn twee competities: de tabel van de selectie heeft geen kolommen voor de play-offs.
  - **De ronde:** de kop boven de wedstrijd, `Eerste ronde` of `Tweede ronde`, met `, wedstrijd 1/2` bij een paar van twee wedstrijden.
    Op de pagina's van 2013 tot en met 2018 staat in het sjabloon `Wedstrijd 1` en `Wedstrijd 2`, zonder `/2`, en de lezer neemt dan twee wedstrijden aan.
    Verlenging staat er ook als `(nv)`; dat leest de lezer zoals `n.v.`.
    De stand na 90 minuten bewaart hij alleen bij een ronde in één wedstrijd, zoals bij de Conference League.
  - **De jaren:** sc Heerenveen speelde de play-offs in 2013, 2014, 2015, 2017 en 2018, dus in de seizoenen 2012/13, 2013/14, 2014/15, 2016/17 en 2017/18.
    Een jaar zonder wedstrijd van ons (2011, 2012, 2016, 2019) is geen fout en geen bron.
    De pagina van 2020 bestaat niet (404), en een ontbrekende pagina is geen mislukking.
  - **De seizoenen die niet lezen:** wat een seizoen nog niet laat lezen (#457, #670), houdt ook zijn play-offs buiten, want de pagina's van een seizoen horen bij elkaar.
- **Waarom:** een bezoeker ziet de naam die bij het seizoen hoort, en de bestaande rijen, adressen en teksten veranderen niet.
  Een seizoen heeft de ene of de andere, dus de sleutel per seizoen, competitie en ronde blijft uniek.
  De pagina's hebben dezelfde sjablonen, dus de lezer is bijna dezelfde: alleen de kop, de rondes en `(nv)` zijn nieuw.
- **Alternatieven:** één algemene naam zoals `Play-offs Europees voetbal` (dat hernoemt bestaande rijen en klopt voor geen van beide).
  De Europa League-play-offs als bekerwedstrijd bewaren (de ronde, de schakelaar en de bijschriften zeggen dan iets wat niet klopt).
