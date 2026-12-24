# Speeltijd heeft de kaart Minuten per doelpunt, per seizoen, met minstens 3 doelpunten

- **Datum:** 21 december 2026
- **Besluit:** Speeltijd krijgt de kaart Minuten per doelpunt (`#minuten-per-doelpunt`, #2292): de vijf plaatsen met de spelers die het vaakst scoren per speelminuut, direct na Minuten in de zijkolom.
  - **Hoe het telt:** de minuten van een speler in de wedstrijden met een verslag dat `klaar` is, gedeeld door zijn doelpunten in die wedstrijden, afgerond op hele minuten (`minutesPerGoalPlaces` in `report-figures.ts`).
    Verlenging telt mee, een strafschop telt als doelpunt en een eigen doelpunt nooit, zoals Doelpuntenmakers.
  - **Drempel:** minstens 3 doelpunten in die wedstrijden (`minutesPerGoalMinGoals`), voor de gekozen competitie.
    Een speler zonder minuten staat er niet.
  - **Volgorde:** het laagste getal bovenaan.
    Gelijke afgeronde getallen delen een plaats en de volgende plaats wordt overgeslagen; binnen een plaats staan de spelers op achternaam; een gelijke stand over de rand van de top blijft bijeen.
  - **Wanneer de kaart er is:** als minstens de helft van de gespeelde wedstrijden van de keuze een verslag heeft (`reportsCoverSeason`), per gekozen competitie.
    Anders ontbreekt de kaart, zonder zin: 19 van de 37 seizoenen hebben te weinig verslagen, en een lege kaart per seizoen zegt niets.
    Heeft het seizoen genoeg verslagen maar haalt niemand 3 doelpunten, dan zegt de kaart dat in een zin.
  - **Zonder balk:** de tabel heeft één kolom zonder balk en zonder vet (`plain` van `TopScorersTable`).
  - **Wat de kaart telt:** een regel onder de tabel zegt hoeveel doelpunten en wedstrijden de kaart telt, uit hoeveel er zijn, en "Telt alle 31 doelpunten." als alles bekend is (`minutesPerGoalSentence`).
    Zo ziet de lezer waarom een speler hier minder doelpunten heeft dan op Doelpuntenmakers.
  - **Gegevens:** geen migratie; de cijfers zijn die van `readPlayerReportStats`, dus gelijk aan Minuten en Assists.
- **Waarom:** de kaart Doelpuntenmakers laat niet zien dat een invaller of een spits met minder minuten toch vaak scoort.
  Een eigen kaart heeft andere doelpunten, andere spelers en een andere volgorde dan Doelpuntenmakers, en hoort bij de gegevens en de poort van Minuten en Assists.
  Een vaste drempel van 3 doelpunten is makkelijk te zeggen en houdt spelers van een half seizoen erin.
  Een balk wijst de verkeerde kant op bij een getal waarvan lager beter is.
  Een lijst aller tijden is er niet, volgens _Geen lijst aller tijden van wedstrijden, minuten, assists en kaarten per speler_ (14 november 2026), en een versie voor assists wacht tot de assists compleet zijn, net als Betrokken bij doelpunten.
- **Alternatieven:** een schakelaar op Doelpuntenmakers (`SwitchLinks`); een kolom naast de doelpunten; een drempel van een kwart van de speeltijd; "per 90"; een omgekeerde balk.
- **Later:** zie _De kaarten Assists, Betrokken bij doelpunten, Invallers die scoorden en Minuten per doelpunt staan op Doelpunten, in twee gelijke kolommen_ (21 december 2026): de kaart staat op Doelpunten, onder Betrokken bij doelpunten, en niet meer direct na Minuten.
- **Later:** zie _De doelpuntenmakers van een seizoen tonen minuten per doelpunt in een kolom die te sorteren is_ (23 december 2026): de kaart vervalt, en de drempel van 3 doelpunten geldt alleen nog voor de tabel met alle spelers.
