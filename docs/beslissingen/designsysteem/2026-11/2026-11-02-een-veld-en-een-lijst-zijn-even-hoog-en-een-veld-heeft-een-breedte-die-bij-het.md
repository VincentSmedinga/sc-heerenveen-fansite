# Een veld en een lijst zijn even hoog, en een veld heeft een breedte die bij het antwoord past

- **Datum:** 2 november 2026
- **Besluit:** `Input` en `Select` zetten hun hoogte (`block-size`) op het token voor de hoogte van een knop, in beide maten.
  Een verhaal meet in de browser dat ze even hoog zijn, gewoon en compact (`Tokens/Dichtheid`).
  - `Input` heeft `width`: `default` (de hele regel, tot een maximum), `narrow` (een paar tekens, voor een score of een minuut) en `natural` (de breedte die de browser aan een datum of een tijd geeft).
  - `Select` heeft `width`: `default` en `natural` (zo breed als de keuze die hij laat zien).
  - Waar de browser `field-sizing: content` kent, past een smal veld zich aan de inhoud aan, en een lijst aan zijn keuze.
    De browsers die het niet kennen, houden een vaste breedte of de breedte die ze zelf geven; het staat in `@supports`.
  - Zonder `width` verandert niets.
- **Waarom:** in de compacte dichtheid was een `Input` 36,5 pixels hoog en een `Select` 36.
  Chrome geeft een lijst een regelhoogte van `normal` en neemt `line-height` niet over, dus alleen een minimale hoogte hield ze niet gelijk.
  Een score, een minuut en een tijd hebben geen veld van 30 rem nodig, en een rustig scherm laat dat zien.
- **Nadeel:** een vaste hoogte laat de tekst in een veld niet groeien als de tekstmaat toeneemt; de hoogte is in rem, dus ze groeit met de grootte van de letters in de browser.
- **Alternatieven:** `line-height` op de lijst zetten; Chrome negeert dat.
  De hoogte aan de inhoud overlaten, zoals het was.
  Een breedte in rem per veld; de maat hoort bij het antwoord, en een veld met een vaste breedte past niet bij een andere lettergrootte.
