# `TopScorersTable` kan een derde kolom met cijfers hebben, en dat is de vette kolom

- **Datum:** 21 december 2026
- **Besluit:** `TopScorersTable` heeft `thirdFigure`: een derde kolom met cijfers na de tweede, uit `tableColumns`, met het getal `third` van elke rij (#2289).
  De kaart Betrokken bij doelpunten op Speeltijd gebruikt hem voor het totaal van doelpunten en assists.
  - **Vet, zonder balk:** de plekken staan op het totaal, dus de derde kolom is de vette.
    De eerste en de tweede zijn gewoon, en de tabel heeft geen balk, zoals met `secondFigure`.
    Vet is niet het enige teken: de kop zegt "totaal" voor een schermlezer en de legenda onder de tabel zegt het ook.
  - **Een rij:** spelers die een rij delen hebben in alle drie de kolommen hetzelfde getal.
  - Zonder `thirdFigure` is de tabel zoals hij was.
- **Waarom:** de kaart heeft drie cijfers, en een derde kolom is de kleinste wijziging aan een onderdeel dat al twee kan hebben.
- **Alternatieven:** een lijst `figures` met alle kolommen (verandert elke pagina die `figure` en `secondFigure` gebruikt); een nieuw onderdeel (twee tabellen die hetzelfde doen); alleen het totaal tonen (dan zie je niet hoe het totaal is opgebouwd).
- **Later:** zie _Een weggelaten cijfer in de tweede of derde kolom van `TopScorersTable` is een streepje_ (29 december 2026, #2847): een onbekend cijfer is niet vet.
