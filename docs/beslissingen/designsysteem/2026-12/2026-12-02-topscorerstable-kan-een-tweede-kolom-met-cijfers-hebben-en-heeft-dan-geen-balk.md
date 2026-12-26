# `TopScorersTable` kan een tweede kolom met cijfers hebben, en heeft dan geen balk en geen vette kolom

- **Datum:** 2 december 2026
- **Besluit:** `TopScorersTable` heeft `secondFigure`: een tweede kolom met cijfers na de eerste, uit `tableColumns`, met het getal `second` van elke rij (#1893).
  De kaart Kaarten op Speeltijd gebruikt hem voor geel en rood.
  - **Geen balk en geen vette kolom:** de pagina zet de plekken in de volgorde van beide samen, zoals de gele en de rode kaarten.
    Geen van de twee kolommen is dan de volgorde, dus geen van de twee is vet en geen heeft een balk.
    Een balk bij Geel zou korter zijn bij een speler die hoger staat.
  - **Kop en legenda:** elke kolom heeft het pictogram en het woord van zijn `TableColumn`, voor een schermlezer in de kop en voor het oog in de legenda onder de tabel.
    Kleur is zo nooit het enige teken.
  - **Een rij:** spelers die een rij delen, hebben in beide kolommen hetzelfde getal.
    De pagina zet spelers met een andere verdeling op dezelfde plek in een eigen rij.
  - Zonder `secondFigure` is de tabel zoals hij was: één vette kolom met balken.
- **Waarom:** het issue vroeg één tabel voor de lijsten, zonder nieuw onderdeel, en een tweede kolom is de kleinste wijziging.
- **Alternatieven:** een nieuw onderdeel voor de kaarten (twee tabellen die hetzelfde doen); `DataTable` met plekken (een andere look dan de lijsten ernaast); de balk bij het totaal houden (het totaal staat niet in de tabel, dus de balk zou een getal tonen dat je niet ziet).
  **Later:** zie _`TopScorersTable` kan een derde kolom met cijfers hebben, en dat is de vette kolom_ (21 december 2026): met `thirdFigure` is de laatste kolom het totaal waarop de plekken staan, en is die vet.
  **Later:** zie _`TopScorersTable` heeft `plain` voor een lijst waarin een lager getal beter is_ (21 december 2026): ook één kolom kan zonder balk en zonder vet.
- **Later:** zie _Een ranglijst heeft alleen staven als de getallen echt verschillen_ (26 december 2026, #2650): een staaf staat er alleen nog als het hoogste getal 6 of meer is en het laatste getoonde hoogstens driekwart daarvan.
