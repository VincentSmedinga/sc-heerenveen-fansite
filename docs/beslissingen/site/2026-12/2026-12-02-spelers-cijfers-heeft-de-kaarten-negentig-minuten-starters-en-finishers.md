# Spelers · Cijfers heeft de kaarten Negentig minuten, Starters en Finishers

- **Datum:** 2 december 2026
- **Besluit:** `/spelers/cijfers` en `/spelers/cijfers/<seizoen>` hebben drie zachte kaarten in de zijkolom, op dezelfde manier als Assists, Minuten en Invallers die scoorden: Negentig minuten, Starters en Finishers (#1881).
  Elke kaart is een top 5 met gedeelde plekken (`rankedPlaces` en `RankingCard`), de meeste bovenaan, bij gelijke aantallen op achternaam.
  Er is geen nieuw onderdeel en geen nieuwe look.
  - **De namen:** de kaarten heten Negentig minuten (de wedstrijden die hij van begin tot eind speelde), Starters (de keren dat hij eruit ging voor een ander) en Finishers (de keren dat hij erin kwam).
    Hun ankers zijn `#negentig-minuten`, `#starters` en `#finishers`, en de balk "Op deze pagina:" noemt ze zo.
    De kolom van Negentig minuten heet "volle wedstrijden", niet "basis", want het getal telt de wedstrijden van begin tot eind en niet de opstellingen.
  - **Wat ze tellen:** Negentig minuten telt de wedstrijden waarin hij in de basis stond, niet werd gewisseld en geen rode of geel-rode kaart kreeg, dezelfde regel als `wholeMatches` in `apps/site/src/player-seasons.ts` voor de nul van een doelman.
    Een verlenging telt als een hele wedstrijd.
    Starters telt de keren dat hij eruit ging voor een ander, de kolom gewisseld van Alle spelers (`substitutedOff`).
    Finishers telt de keren dat hij erin kwam, de kolom ingevallen (`substitutions`).
    Een speler die inviel en daarna werd gewisseld, telt in de twee laatste kaarten.
  - **Aantallen, geen aandelen:** wie meer wedstrijden speelt, staat hoger, zoals bij elke andere kaart.
    Hoe vaak hij het deed ten opzichte van zijn wedstrijden, komt op de pagina van de speler (#1880).
  - **Waar en wanneer:** alleen bij een seizoen met minstens één verslag dat klaar is, en niet op `/spelers/cijfers/alle`: de opstellingen kennen we maar van een deel van de seizoenen, dus een telling over alle seizoenen zou spelers overslaan (#1207, #1226).
    De kaarten volgen de keuze van competitie en zeggen onder de kaart van hoeveel gespeelde wedstrijden ze geen verslag hebben, met dezelfde zin als de kaarten ernaast.
  - **Leeg:** de kaart blijft staan met een zin, zonder knop voor een afbeelding: "Nog niemand speelde een volle wedstrijd.", "Nog niemand werd gewisseld." en "Nog niemand viel in.", en voor een afgelopen seizoen met zijn naam, zoals "In 2005/06 viel niemand in." (zie _Elke tekst van een afgelopen seizoen noemt dat seizoen_).
  - **Volgorde en plek:** na Invallers die scoorden in de zijkolom, met de ankers `#negentig-minuten`, `#starters` en `#finishers`, en in de balk "Op deze pagina:" de links Negentig minuten, Starters en Finishers.
  - **Geen migratie:** `readPlayerReportStats` geeft per speler `wholeMatches` erbij, naast `starts` en `substitutedOff`.
    Er is geen nieuwe kolom en geen nieuwe vraag.
- **Waarom:** de gegevens zijn er al, en de drie vragen horen bij een supporter die over spelers praat: wie speelt altijd door, wie gaat vaak eruit, wie is de invaller.
  Een bestaand patroon houdt de pagina rustig en het werk klein.
- **Alternatieven:** twee kaarten zonder Starters (de tabel Alle spelers heeft die kolom al, maar daar valt hij niet op); de kaarten rangschikken op het aandeel van zijn wedstrijden met een ondergrens van tien wedstrijden (eerlijker, maar nog een regel om uit te leggen, en een klein seizoen laat de kaart leeg); één kaart met drie lijsten (past niet in `RankingCard`); de kaarten ook bij alle seizoenen (zie hierboven).
- **Later:** zie _Alles onder `/spelers/cijfers` vervalt, zonder omleiding_ (2 december 2026): de kaarten staan op Speeltijd, niet meer op `/spelers/cijfers`, met dezelfde ankers (#1885, #1890).
- **Later:** zie _De cijfers van spelers tellen elk verslag met onze elf basisspelers_ (25 december 2026): voor de cijfers van onze spelers telt elk verslag met onze elf basisspelers, ook als het niet af is.
