# Rondom heeft een kaart Stadions met de uitstadions, op een eigen pagina

- **Datum:** 21 december 2026
- **Besluit:** Rondom krijgt de kaart Stadions en de pagina `/wedstrijden/rondom/stadions` met alle stadions waar sc Heerenveen niet thuis speelde (#2245).
  - **Wat telt:** gespeelde wedstrijden met een score die geen thuiswedstrijd waren: uitwedstrijden en wedstrijden op neutraal terrein (`isAtHome` uit `@fansite/db/venue`).
    Ons eigen stadion telt niet mee.
    Een wedstrijd zonder bekend stadion staat niet in de tabel; de regel onder de tabel zegt van hoeveel wedstrijden we het stadion niet kennen.
  - **Eén rij per stadion,** op `matches.stadium_id`, dus een stadion dat twee clubs gebruiken heeft één rij met de wedstrijden tegen beide clubs.
    De naam is de laatste in `stadium_names`, ook voor een wedstrijd van lang geleden, met de plaats erachter.
  - **De kaart** volgt de opbouw van Scheidsrechters in Nederland: bij alle seizoenen de eerste 10 plaatsen (`topStadiumCount`, met alle stadions die de laatste delen), zonder sorteerknoppen en met de link "Alle 89 stadions"; bij één seizoen elk stadion, sorteerbaar.
    Het aantal in de link is dat van de pagina, welke competitie ook gekozen is.
    Zonder wedstrijd met een bekend stadion is er geen kaart.
  - **De pagina** heeft elke kolom, geen keuze van competitie, sorteert op elke kolom behalve de plaats en houdt plaats en naam in beeld (`stickyColumns`).
    Een rij heeft geen link: de zoekpagina van de wedstrijden kan nog niet op stadion zoeken.
  - **Gegevens:** een eigen query, `listAwayStadiumMatches`, die alleen de uitwedstrijden leest.
    `PublicMatch` krijgt geen velden erbij, en er is geen migratie.
  - **Anker:** `stadions`.
- **Waarom:** ons eigen stadion heeft 650 wedstrijden en zou de lijst overheersen.
  89 stadions passen niet op de kaart, en de scheidsrechters werken zo ook.
  De kaart rangschikt stadions en geen clubs, en wijkt in opbouw niet af van de scheidsrechters.
  Neutraal terrein hoort bij de plek waar we speelden.
- **Alternatieven:** alle stadions tellen, ons eigen erbij; eerst een ontwerp dat de kaart van Tegenstanders onderscheidt; alleen de kaart zonder pagina; wedstrijden op neutraal terrein weglaten.
- **Later:** (24 december 2026, #2546) de kaart staat alleen nog op Rondom van alle seizoenen, niet bij een seizoen.
- **Later:** zie _De kaart Stadions heeft "Toon meer" voor winst, gelijk en verlies_ (26 december 2026, #2667).
