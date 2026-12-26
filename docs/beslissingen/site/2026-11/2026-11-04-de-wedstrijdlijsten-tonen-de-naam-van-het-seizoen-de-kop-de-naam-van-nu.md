# De wedstrijdlijsten tonen de naam van het seizoen, de kop de naam van nu

- **Datum:** 4 november 2026
- **Besluit:** heeft een club een lijst van namen (#705), dan tonen de wedstrijdlijsten en teksten de naam die gold in het seizoen van de wedstrijd, en bij een start met een dag op de dag van de wedstrijd.
  De kop van de pagina van de club toont de naam van nu.
  Zonder lijst, of voor een wedstrijd van vóór de eerste start, blijft het de schrijfwijze van Wikipedia (`matches.opponent`).
  - **Waar de naam wordt bepaald:** in de queries `listSeasonMatches` en `listClubMatches` van `@fansite/db`, met `nameOnDay` en `withSeasonNames` in `club-name-periods.ts`.
    Elke pagina die een wedstrijd toont, krijgt zo de naam van het seizoen zonder een regel eigen code: de wedstrijdlijsten, `noteworthy`, de laatste vijf en de pagina van een club.
    `listSeasonMatches` leest het nummer van de club erbij en geeft het niet door.
  - **Wat de datum is:** een seizoen telt als 1 juli van zijn eerste jaar, een dag als die dag, en de wedstrijd telt met zijn datum (`matchDate`).
  - **Het beheer niet:** de schermen voor wedstrijden lezen `matches.opponent` zelf (`match-entries.ts`) en tonen dus altijd de schrijfwijze van Wikipedia, want daar vergelijkt de redactie met de bron.
- **Waarom:** een lezer ziet FC Zwolle in 2011/12, wat de club toen heette, en de kop zegt wie de club nu is.
  De regel "Eerder" legt het uit.
- **Nadeel:** dezelfde club heeft op één pagina twee namen: de kop en de rijen eronder.
- **Alternatieven:** overal de naam van nu (de uitslag van 2011/12 noemt dan een club die nog niet zo heette); de naam bepalen in elke pagina (een regel code per pagina die er een vergeet).
- **Later:** zie _De tabellen van een seizoen noemen een club met de naam uit zijn lijst_ (6 december 2026): ook de Stand, de Eindstand, Speelronde en Opvallende uitslagen tonen de naam van het seizoen, dus op die pagina's heeft een club niet meer twee namen.
- **Later:** de zoekresultaten van Wedstrijden zoeken tonen sinds 6 december 2026 ook de naam van de dag (`listSearchableMatches` gebruikt `withSeasonNames`, #1968), en de lijsten van 14 clubs komen uit een vaste tabel (zie _De namen per periode komen één keer uit een vaste tabel, en daarna van de redactie_ in `hosting-en-data/`).
  Het filter op club houdt de naam van nu, want het kiest een club over alle seizoenen.
- **Later:** `noteworthy` is weg, met de kaart Opmerkelijk (#2668, 26 december 2026).
