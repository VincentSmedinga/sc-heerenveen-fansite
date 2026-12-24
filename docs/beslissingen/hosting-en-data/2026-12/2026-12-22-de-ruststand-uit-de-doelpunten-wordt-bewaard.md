# De ruststand uit de doelpunten wordt bewaard

- **Datum:** 22 december 2026
- **Besluit:** de ruststand die uit de doelpunten volgt, wordt bewaard met de bron `doelpunten` (#2360), en de wedstrijdpagina rekent hem nog steeds bij het lezen uit.
  - **De regel:** `halfTimeFromGoals` in `@fansite/shared/half-time-from-goals` geeft een ruststand voor een gespeelde wedstrijd met een uitslag als elk doelpunt een minuut heeft, het aantal doelpunten van elke kant in de reguliere speeltijd gelijk is aan de uitslag van die kant (bij verlenging de stand na 90 minuten, en zonder die stand niets) en geen doelpunt in minuut 46 of 47 staat zonder blessuretijd.
    De oude Fansite schreef geen blessuretijd, dus een doelpunt in 46 kan 45+1 zijn, en dat is niet te zien.
    Een wedstrijd zonder doelpunten en met uitslag 0–0 krijgt 0–0.
    Het verslag hoeft niet klaar te zijn.
  - **De stap:** `updateHalfTimeFromGoals` in `@fansite/db/half-time-from-goals` vult een lege ruststand, ververst een ruststand met de bron `doelpunten` en maakt hem leeg als de doelpunten niet meer voldoen.
    Een ruststand met de bron `redactie` of `oude-fansite` blijft altijd zoals hij is, en een tweede run verandert niets.
    De update noemt de bron die de stap zag, dus een stand die de redactie net bewaarde, wordt niet overschreven.
  - **Waar hij draait:** als laatste stap van de gewone import, en in de transactie waarin de redactie het verslag, de doelpunten of de uitslag van één wedstrijd bewaart, of zo'n invoer terugzet, zodat de redactie het meteen ziet.
    Een uitslag die verandert, maakt de ruststand nog steeds leeg (`dropHalfTimeThatNoLongerFits`), ook die met de bron `doelpunten`, en de volgende run leidt hem opnieuw af als het kan.
  - **Het formulier van het verslag:** het toont dezelfde ruststand als de wedstrijdpagina (`shownHalfTime` in `apps/site/src/half-time.ts`), ook als die niet bewaard is, met erbij "Uit de doelpunten" of "Uit het archief van de Fansite" in de uitleg van het veld, die het veld beschrijft.
    Een stand van de redactie krijgt geen vermelding.
    Slaat de redactie de getoonde stand ongewijzigd op, dan blijft bewaard wat er stond, met zijn bron; wijzigt of wist ze hem, dan wordt het `redactie`, of leeg, en dan vult de stap hem weer als de doelpunten het toelaten.
  - **De migratie:** `0139_add_half_time_source_doelpunten` voegt de waarde `doelpunten` toe aan `half_time_source`; de controle `matches_half_time_source_with_the_score` blijft zoals ze was.
  - **Ruststand ontbreekt:** het beheer telt een wedstrijd met een bewaarde ruststand niet meer mee, dus ook niet een met een ruststand uit de doelpunten.
  - **Niet overschreven:** de ruststanden van de oude Fansite die van de afgeleide afwijken (3 van de 531 vergeleken wedstrijden op de kopie van acceptatie van 22 december 2026), ook al spreken bij enkele haar eigen doelpuntminuten haar ruststand tegen.
- **Waarom:** cijfers over ruststanden moeten in de database kunnen rekenen, en bijna 700 wedstrijden hebben al alles wat daarvoor nodig is.
  De toets op de bestaande ruststanden gaf 541 van de 545 gelijk (met de regel voor minuut 46 en 47 erbij 528 van de 531 van het archief van de Fansite en 23 van de 23 van de redactie), en de regel laat de wedstrijden weg waarvan de minuut van een doelpunt te onzeker is.
- **Alternatieven:** niets bewaren en alleen bij het lezen afleiden, wat cijfers in de database onmogelijk maakt (de eerdere beslissing); bewaren met de bron `redactie`, waardoor niet meer te zien is wat de redactie zelf invulde; de afgeleide waarde nooit verversen, waardoor een gecorrigeerd doelpunt een oude ruststand laat staan.
- **Later:** de pagina van een wedstrijd toont en rekent de ruststand niet meer (#2453, 23 december 2026); `shownHalfTime` is er voor het formulier van het verslag.
