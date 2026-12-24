# De oude cijfers voor de twee hoofdtrainers staan in een eigen tabel

- **Datum:** 22 november 2026
- **Besluit:** het exportscript rekent de cijfers van `foppe.dehaan` en `gertjan.verbeek` in `uitblinker_inz` op dezelfde manier uit als die van de spelers (een cijfer dat een bezoeker dubbel gaf telt één keer, het laatste; een cijfer voor een wedstrijdcode die niet meer bestaat valt weg, met een melding) en schrijft ze als `coachRatings` in `ratings-<seizoen>.json`, naast `ratings`.
  Een veld meer in dat bestand, zoals een naam, laat de strikte schematoets falen.
  De stap `trainercijfers` van de import vult de nieuwe tabel `match_coach_ratings` (de bron `oude-fansite`, het gemiddelde, het aantal cijfers en de spreiding, met de wedstrijd en de persoon in `staff`).
  Ze koppelt de trainer aan de persoon die op de datum van de wedstrijd zeker de hoofdtrainer was (`staffOnDay`), en alleen als de naam die van de trainer is waarvoor het cijfer was.
  Een trainer die niet te koppelen is, komt niet in de database, en het logboek van de import meldt dat per wedstrijd.
  De pagina's tonen niets, en de tabel vult zich ook als de instelling van de Uitblinker uit staat.
- **Waarom:** zonder de trainers mist 8 procent van alle cijfers, en een cijfer zonder bekende persoon heeft geen plek in de database.
  Een eigen tabel is nodig omdat `match_player_ratings` naar `players` wijst, een rij per seizoen, en een trainer een persoon van `staff` is.
  De kolommen zijn dezelfde, zodat de trainer van nu (#1478) dezelfde tabel met de bron `fans` kan gebruiken.
- **Alternatieven:** de cijfers voor de trainers weglaten; ze in `match_player_ratings` zetten met een nepspeler (breekt de koppeling met `players`); ze zonder koppeling bewaren.
- **Let op:** de melding voor een trainer zonder koppeling staat in het logboek van de import en niet in een lijst in `docs/`, want het exportscript kent de staf niet: die staat alleen in de database.
  Na de merge draait de eigenaar op acceptatie `import.mjs --old-site`; de stap `trainercijfers` doet de rest.
- **Later:** zie _Fans staat op elke omgeving aan, zonder instelling per onderdeel_ (16 december 2026, #2149): de Uitblinker kan niet meer uit staan; de tabel vult zich zoals hier.
- **Later:** de onderdelen van Fans heten nu Foarsizzing (was Prognose), Útblinker (was Uitblinker), Fankwis (was Fantest) en Fan ’e tribune (was Van de tribune); zie _De onderdelen van Fans hebben Friese namen: Foarsizzing, Útblinker, Fjouwer, Fankwis en Fan ’e tribune_ en _De adressen van de onderdelen van Fans volgen hun Friese namen_.
