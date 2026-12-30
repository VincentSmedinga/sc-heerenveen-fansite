# De import voegt de personen samen die de projecteigenaar als één persoon aanwees

- **Datum:** 10 november 2026
- **Besluit:** staat een titel in `personTitleAliases` en is hij nog een eigen persoon, dan voegt de import hem samen met de persoon van de titel die blijft (#1027).
  - **Wanneer:** aan het begin van de import van de wedstrijden, van de selectie en van een vorige selectie (`mergeListedPersons`), dus ook elk uur.
    Er is geen losse opdracht.
    Is er niets samen te voegen, dan kost het één query en meldt de run niets.
  - **Wat meegaat:** de spelers en doelpunten (`players.person_id` en `match_goals.person_id`), de titels in `person_pages`, de nationaliteiten en de posities.
    De oude titel blijft in `person_pages` staan.
    Een latere import vindt de persoon daardoor terug en maakt geen tweede.
  - **Twee rijen in één seizoen:** heeft de persoon daarna twee rijen in `players` van hetzelfde seizoen, dan worden ze één rij (`mergePlayerInto`, dat de stap `spelers` van de oude fansite ook gebruikt).
    De rij met de titel die blijft als pagina gaat voor, dan de rij uit de betere bron, dan de oudste.
    De doelpunten, de opstellingen, de seizoenscijfers en de verschillen in die cijfers gaan mee.
    Wat de rij die blijft mist (positie, rugnummer, land, pagina), neemt hij over.
    Hebben beide rijen cijfers voor dezelfde competitie en verschillen die, dan blijven de cijfers van de rij die blijft en waarschuwt de import.
    Staan beide rijen in de opstelling van dezelfde wedstrijd, dan blijft de tweede regel in het verslag staan, zonder speler.
  - **Wikidata:** het Q-nummer, het nummer van het artikel, de geboortedatum, de geboorteplaats en de linie zijn die van de persoon die blijft.
    Wat hij mist, neemt hij over van de andere.
    Hebben beide een Q-nummer, een artikel of een geboortedatum en verschillen die, dan blijft de eerste staan.
    De import geeft dan een waarschuwing met `Persons:` en beide titels, zodat de redactie ernaar kijkt.
    Bij een Q-nummer of een artikel noemt de waarschuwing beide nummers.
    Bij een geboortedatum zegt hij alleen dat de datums verschillen: een geboortedatum is een persoonsgegeven en hoort niet in het logboek.
    **Later:** sinds 12 november 2026 gaat een geboortedatum van de redactie (`manual`) voor op een van Wikidata, zoals een jaar van overlijden; zie _De geboortedatum heeft een bron, en de importer laat die van de redactie staan_.
  - **Een tabel die de andere schrijfwijze nog schrijft:** de import van de selectie en van een vorige selectie zet de pagina en de naam eerst om in de schrijfwijze die blijft (`chosenSpelling`).
    Zonder dat kreeg `Jan-Harm Schippers` een tweede rij naast `Jan Harm Schippers`, met dezelfde persoon, en kwam de oude schrijfwijze terug.
    Een naam zonder link wordt ook omgezet; een naam met een link naar een ander artikel is een ander mens en blijft zoals hij is.
  - **Een rij die de andere schrijfwijze nog heeft:** vóór het opslaan van de selectie krijgt zo'n rij van dat seizoen de schrijfwijze die blijft (`storeChosenSpellings`), en hij houdt zijn `id`.
    Heeft het seizoen al een rij in de schrijfwijze die blijft, dan gaat de andere rij daarin op (`mergePlayerInto`).
    Zonder dat vond de import de rij niet meer, omdat hij de tabel al in de nieuwe schrijfwijze las, en kwam er een tweede rij.
    De zoekterm volgt de nieuwe naam: `van den Berg`, `Samardžić`.
  - **Alleen de andere schrijfwijze bestaat:** de persoon krijgt de titel die blijft en houdt zijn `id`.
    Zijn naam wordt de naam die de import uit die titel afleidt, of die van de lijst `personNames`.
  - **De spelers van de oude fansite:** de stap `spelers` zet de naam om met `oldSiteNameCorrections` en voegt de oude rij samen met de nieuwe.
    Verschilt de oude naam alleen in accenten (`Radoslav Samardzic`), dan noemt de database het dezelfde naam (`utf8mb4_unicode_ci`) en kan er geen tweede rij komen.
    De stap geeft die rij dan de gekozen schrijfwijze, als het zijn eigen rij is: bron `verslag`, geen pagina en geen persoon.
    De zoekterm van een omgezette naam is de achternaam uit de oude tabel als de gekozen naam daarop eindigt (`Schippers`, niet `Harm Schippers`).
  - **Het logboek:** één waarschuwing per persoon, zoals `Persons: 'Ugur Yıldırım' is merged into 'Uğur Yıldırım'`, en alleen in de run die samenvoegt.
- **Waarom:** de lijst voegde alleen titels samen die nog geen persoon waren, en deze vier bestonden al twee keer.
  De titels van personen vergelijkt de database teken voor teken (`utf8mb4_bin`), dus `Ugur` en `Uğur` zijn daar twee personen.
  Met de samenvoeging in de gewone import hoeft niemand op acceptatie of productie een opdracht te draaien.
- **Alternatieven:** een migratie (kent de vier namen alleen op het moment van schrijven, en een volgend paar vraagt weer een migratie).
  Een losse opdracht (iemand moet eraan denken, op elke omgeving).
  De persoon die verdwijnt weghalen zonder om te zetten (`person_id` wordt dan leeg, en de doelpunten en spelers raken hun persoon kwijt).
  De cijfers van twee rijen optellen (de twee rijen zijn dezelfde tabel van Wikipedia, dus dat telt dubbel).
- **Later:** van twee rijen van één seizoen blijft sinds 10 november 2026 eerst de rij van de redactie, en een naam van de redactie gaat mee naar de persoon die blijft; zie _Een speler van de redactie en een speler van de import worden één rij_.
  Een rij met een naam of pagina van de redactie houdt die bij `storeChosenSpellings`.
- **Later:** de opgeslagen bron `verslag` heet sinds 30 december 2026 `wedstrijdgegevens` (#2940).
  Zie _Ook opgeslagen waarden die niemand ziet, krijgen de nieuwe naam_.
