# De tabel `club_stadiums` gaat weg, en de naam van de dag komt uit `stadium_names`

- **Datum:** 16 november 2026
- **Besluit:** de tabel `club_stadiums` is weg (#1301).
  De velden van een club en de namen van die velden staan in `club_home_grounds` en `stadium_names`, en de site leest ze daar.
  - **De migratie:** `0084_drop_club_stadiums` laat de tabel vallen.
    Op acceptatie had de tabel op 16 november 2026 geen rijen, dus er wordt niets gekopieerd.
    Heeft een tabel toch rijen, dan faalt de migratie met een melding: de eerste opdracht voegt een controle toe die geen rij kan halen, en MariaDB weigert die bij een tabel met rijen.
    De naam van de controle (`club_stadiums_still_has_rows_copy_them_to_stadium_names_first`) staat in de foutmelding en zegt wat er moet gebeuren.
    De opdrachten kunnen opnieuw draaien, want een migratie die halverwege stopte, maakt zich bij de volgende start af.
  - **De naam van de dag in SQL:** `stadiumOnTheDay` in `stadiums.ts` is een stuk SQL, geen aparte vraag per wedstrijd.
    Het kiest de laatste naam van het gekoppelde stadion die op de dag van de wedstrijd al was begonnen (een dag of 1 juli van het seizoen), en zonder stadion de tekst van de bron.
    De lijsten van de pagina's (`listClubMatches`, `listSeasonMatches` en `listSearchableMatches`) geven hem als `stadium`, dus elke plek op de site toont dezelfde naam.
    De schermen van het beheer lezen `matches.stadium` zelf, want de redactie ziet de tekst van de bron.
  - **Een gekozen stadion blijft:** zijn de gegevens van een wedstrijd door de redactie ingevoerd (`facts_edited`) en wijkt het stadion af van wat de tekst, de dag en de thuisclub geven (`hasChosenStadium`), dan zet `linkMatchToStadium` het niet meer om uit de tekst.
    Een koppeling die de import maakte, volgt de tekst ook nadat de redactie andere gegevens invoerde.
    De snapshot `before_match` bewaart `stadiumId`, zodat het terugzetten van een invoer het stadion terugzet.
  - **Het logboek:** `stadium.save` en `stadium.reset` blijven in de lijst van acties, want oude rijen in het logboek hebben ze.
    Nieuwe rijen komen er niet meer bij.
- **Waarom:** een tabel die naast de nieuwe tabellen een eigen lijst namen houdt, laat twee waarheden bestaan over hetzelfde veld.
  De naam van de dag kan alleen kloppen als hij uit de namen van het stadion komt.
- **Nadeel:** een naam die de redactie alleen in `club_stadiums` kende, bestaat niet meer; op acceptatie waren dat geen rijen.
- **Alternatieven:** de rijen in een migratie kopiëren (er zijn er geen, en een kopie naar een stadion kan niet zonder te raden welk stadion het is); de tabel laten staan en alleen niet meer lezen (twee bronnen); de naam van de dag in TypeScript uitrekenen (een vraag of een groot gegeven per wedstrijd).
- **Later:** zie _Opslaan in Beheer verandert het stadion alleen als de redacteur dat doet_ (20 december 2026): het formulier toont elk gekoppeld stadion dat de tekst niet geeft, ook zonder ingevoerde gegevens.
