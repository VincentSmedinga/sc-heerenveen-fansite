# Resultaten telt de uitslagen per dag van de week

- **Datum:** 2 december 2026
- **Besluit:** op Resultaten staat onder Uitslagen geteld de kaart "Per dag van de week", bij een seizoen en bij alle seizoenen (#1822).
  - **De rijen:** een rij voor elke dag waarop we in de keuze speelden, in de vaste volgorde van maandag tot en met zondag, en geen rij voor een dag zonder wedstrijd.
    Er is geen rij "Doordeweeks" voor maandag tot en met donderdag.
    De tabel sorteert niet.
  - **De dag komt uit de datum van de wedstrijd,** niet uit het aanvangsuur en niet uit de tijdzone van de server of van de bezoeker.
    De datum is een kalenderdag (`2026-10-24`), en de kaart leest de dag daarvan in UTC.
    Een wedstrijd die laat op zaterdagavond begint, blijft dus zaterdag.
  - **De wedstrijden:** de gespeelde wedstrijden met een uitslag van de gekozen competitie, dus dezelfde als bij Uitslagen geteld.
    Een wedstrijd met een datum die geen dag is, staat in geen rij.
    Dat kan met de gegevens van nu niet, want elke wedstrijd heeft een datum, maar de kaart zegt het dan: "Van 1 van de 3 wedstrijden kennen we de dag niet."
  - **De kolommen:** de dag, gespeeld, winst, gelijk en verlies, met de korte kopjes en de legenda van de andere tabellen.
    Punten per wedstrijd staat er alleen als elke geteld wedstrijd een competitiewedstrijd is, want de beker geeft geen punten.
    De punten tellen zoals het seizoen ze telde, bij alle seizoenen met drie voor een zege, en een regel onder de tabel zegt het als een seizoen er twee gaf (zie _Een kaart over één seizoen telt de punten zoals dat seizoen ze telde_).
  - **Welke wedstrijden:** een regel onder de tabel zegt het: "Telt de gespeelde wedstrijden met een uitslag in alle competities." of, bij een keuze, "… in de Eredivisie.", "… in de play-offs.", "… in de KNVB Beker en de Johan Cruijff Schaal." of "… in Europa." (`competitionWords`).
  - **De code:** de telling staat in `weekdays.ts` en de kaart in `WeekdaysCard.tsx`, buiten `MatchViews.tsx`, zodat andere kaarten van Resultaten er niet over struikelen.
- **Waarom:** zo kun je nagaan of "op vrijdag winnen we nooit" klopt.
  Het zijn hoogstens zeven korte rijen, en woensdag (competitie en beker) en donderdag (Europa) verschillen te veel voor één rij.
  De datum is bij elke wedstrijd bekend, het aanvangsuur bij 1.335 van de 1.382 gespeelde wedstrijden.
- **Alternatieven:** maandag tot en met donderdag als één rij (vier rijen); de dag uit het aanvangsuur halen waar het er is (het mist bij een deel, en een tijdzone kan de dag verschuiven); een zin die de beste of de slechtste dag noemt (kan later).
- **Later:** de kaart heet sinds 16 december 2026 "Per dag en tijd" en telt ook per uur van de aftrap (#2155), zie _Resultaten telt de uitslagen ook per uur van de aftrap_ en de drie beslissingen daarna.
  De dag komt nog steeds uit de datum, en de tabel met de dagen houdt haar rijen en kolommen.
- **Later:** de kaart heet sinds 26 december 2026 "Speelmoment" (#2700).
  Zie [Per dag en tijd heet Speelmoment](2026-12-26-per-dag-en-tijd-heet-speelmoment.md).
