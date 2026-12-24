# De tabellen van een seizoen noemen een club met de naam uit zijn lijst

- **Datum:** 6 december 2026
- **Besluit:** de Stand, de Eindstand, Speelronde en Opvallende uitslagen tonen voor een club met een lijst de naam van de dag van de rij (#1969).
  De dag van een rij in de stand is `valid_on`, en die van een uitslag in Speelronde is `played_on`.
  Zonder lijst, zonder club of voor een dag vóór de eerste start blijft het de tekst van Wikipedia, en sc Heerenveen houdt altijd zijn eigen schrijfwijze.
  Pagina's over meer seizoenen en de kop van een club houden de naam van nu, en een bezoeker herkent een oude naam via de regel "Eerder" op de pagina van de club.
  Er komt geen tweede naam in een cel.
  - **Welke rij bij welke club hoort:** de naam van de rij is een van de namen van de club (`clubKeysOf`: de naam in de kop, de schrijfwijzen in `club_names`, de namen uit de lijst en de tegenstander van elke wedstrijd tegen de club), vergeleken met `normaliseClubName`.
  - **Waar de naam wordt bepaald:** één keer per seizoen dat de site laadt, in `loadSeason` en `loadLeagueResults` van `src/matches.ts`, met `withTableNames` en `nameBookOf` uit `src/season-names.ts`.
    De lijsten komen uit één query (`listClubsWithNames` in `@fansite/db`), met twee kleine voor de andere namen en de tegenstanders van de clubs die een lijst hebben.
  - **Wat blijft:** `standings` en `league_results` houden de tekst van Wikipedia, want de import vergelijkt daarmee, en `listGroupStandings` blijft de naam van nu tonen.
    De bronvermelding blijft zoals ze is: de cijfers komen van Wikipedia, en de naam is onze weergave, zoals in de wedstrijdlijsten sinds 4 november 2026.
- **Waarom:** een club heeft dan in één seizoen op elke pagina dezelfde naam.
  De lijst van de redactie is gecontroleerd, en Wikipedia schrijft een club op de pagina van een seizoen soms anders dan bij de wedstrijden.
- **Nadeel:** een tabel schrijft een club soms anders dan de pagina van Wikipedia waar de bronvermelding naar wijst.
- **Alternatieven:** de tabellen houden de tekst van Wikipedia (twee namen voor één club in één seizoen); de naam van nu naast de oude naam in elke rij (een nieuwe vorm in smalle cellen op een telefoon).
