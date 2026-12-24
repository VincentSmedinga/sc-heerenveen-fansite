# De play-offs voor de Conference League zijn een derde competitie, een ontbrekende pagina is geen mislukking

- **Datum:** 1 november 2026
- **Besluit:** de import leest de play-offs voor de Conference League van sc Heerenveen als een derde competitie, naast de Eredivisie en de KNVB Beker (#543).
  - **De pagina:** `Play-offs Nederlands voetbal <jaar>`, met het jaar waarin het seizoen eindigt (2027 voor 2026/27).
    De import leest alleen de wedstrijden van sc Heerenveen onder de kop `Play-offs voor de UEFA Conference League` (in 2022 en 2023 met `Europa` erin).
    De play-offs om promotie en degradatie op dezelfde pagina leest hij niet.
  - **De competitie:** `Play-offs Conference League` in `matches.competition`, en de soort `playoffs` in `wikipedia_pages.kind`, met een migratie (`0023_add_conference_playoffs`).
    De ronde is `Halve finale` of `Finale`, de kop boven de wedstrijd, en bij een halve finale over twee wedstrijden (2022 en 2023) `Halve finale, wedstrijd 1/2`.
    Verlenging en strafschoppen leest hij zoals bij de beker, dus de CHECK-constraint voor verlenging staat nu op beide competities (`matches_extra_time_only_in_played_knockout`).
    **Later:** zie _De wedstrijden van de oude fansite komen in `matches`, met een eigen bron, zes nieuwe competities en een tabel voor de statistieken_ in `hosting-en-data/` (7 november 2026): de check laat verlenging toe bij elke competitie behalve `Eredivisie` en `Eerste divisie`, dus een nieuwe waarde hoeft niet meer in de lijst.
  - **Een pagina die er niet is:** Wikipedia geeft 404 zolang de pagina niet bestaat, en dat is geen mislukking.
    De import gaat door met de andere pagina's, schrijft geen fout en telt niet mee voor `failures_in_a_row`, dus ook niet voor de mail van #533.
    De play-offwedstrijden die er al zijn, blijven staan.
    Elk ander antwoord blijft een mislukking, en een pagina zonder de kop van de Conference League ook: dan is hij veranderd.
  - **Een jaar zonder sc Heerenveen:** de pagina heeft de kop en geen wedstrijd van ons.
    Dat is geen fout; de import bewaart geen wedstrijd en noemt de pagina niet als bron.
  - **De cijfers:** de play-offs tellen alleen mee bij "Alle wedstrijden", zoals de beker, en niet in de stand of bij "Eredivisie".
    De schakelaar staat er ook als de enige extra wedstrijd een play-offwedstrijd is.
    De bijschriften noemen "de Eredivisie en de play-offs", of met beide "de Eredivisie, de KNVB Beker en de play-offs".
  - **De spelersstatistieken:** `player_season_stats` houdt twee competities (`statsCompetitions`), want de tabel van de selectie heeft geen kolommen voor de play-offs.
    De doelpuntenmakers van de wedstrijd staan wel in `match_goals`.
- **Waarom:** de halve finale van 2026 (FC Utrecht – sc Heerenveen 3–2) en die van 2025 (AZ – sc Heerenveen 4–1) stonden nergens op de site, terwijl supporters ze tellen.
  Een play-offwedstrijd is geen bekerwedstrijd, dus een eigen competitie laat de ronde en de naam kloppen, en laat de cijfers van de Eredivisie en de beker ongemoeid.
  De pagina komt pas in mei: zonder uitzondering voor 404 zou de import van een lopend seizoen negen maanden per jaar mislukken en de mail van #533 vullen.
  De wedstrijden die er zijn laten staan bij een ontbrekende pagina voorkomt dat een hernoemde pagina ze stil laat verdwijnen met alleen een melding dat ze weg zijn; een pagina die er nog is maar de kop mist, geeft wel een fout.
- **Nadeel:** de import vraagt elk uur een vierde pagina, ook in een seizoen dat nog geen play-offs heeft; dat is één verzoek extra dat met 404 antwoordt.
  Een pagina die verdwijnt, melden we niet: alleen een andere fout telt als mislukking.
  Seizoenen voor 2021/22 hebben een andere kop (play-offs voor de Europa League) en geven een fout; #457 beslist wat daarmee gebeurt.
- **Alternatieven:** de play-offs als bekerwedstrijd bewaren (de schakelaar, de bijschriften en de ronde zouden iets zeggen wat niet klopt).
  Een 404 als mislukking tellen (de mail van #533 komt dan bij elk lopend seizoen).
  Een aparte tabel voor de play-offs (alle lijsten en cijfers moeten dan twee bronnen lezen).
  De play-offwedstrijden verwijderen als de pagina er niet is (een hernoemde pagina laat dan stil wedstrijden verdwijnen).
  De pagina pas vragen na 1 mei (een regel en een test erbij voor één verzoek per uur).
- **Later:** zie _De play-offs voor de Europa League zijn een eigen competitie, naast die voor de Conference League_ (3 november 2026): de pagina van de play-offs wordt ook vóór 2020/21 gelezen, onder de kop van de Europa League en als competitie `Play-offs Europa League`.
  Seizoenen voor 2021/22 geven dus geen fout meer om de kop.
  De Conference League blijft zoals hier staat.
