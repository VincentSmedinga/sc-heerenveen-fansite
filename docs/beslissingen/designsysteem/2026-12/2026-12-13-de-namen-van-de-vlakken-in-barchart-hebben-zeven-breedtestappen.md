# De namen van de vlakken in `BarChart` hebben zeven breedtestappen

- **Datum:** 13 december 2026
- **Besluit:** `barChartSliceSteps` heeft zeven stappen, elk genoemd naar de breedte van de grafiek waarop hij begint: `from0`, `from8`, `from12`, `from18`, `from20`, `from32` en `from56` (#2029).
  - **De breedtes** zijn in rem, dus ze volgen de tekstgrootte: met tekst op 200 procent telt een grafiek als half zo breed.
    8, 12, 18, 20 en 32 rem zijn breedtes die de grafiek al had voor zijn getallen (#1794).
  - **Rijen en grootte:** onder 32 rem vijf rijen en namen van 10,5 pixels, vanaf 32 rem namen van 12 pixels, en vanaf 56 rem vier rijen.
    De naamzone wordt dus niet hoger dan voorheen.
  - **De klassen** van een naam volgen de stap: `hf-bar-chart-name-off-<stap>` en `-end-<stap>`, en elke stap in de CSS toont weer wat de stap ervoor wegliet.
  - **`readerLetterSpacing`,** de 0,12 em van WCAG 1.4.12, komt uit het pakket, zodat een pagina de breedte van een naam er ook mee telt.
- **Waarom:** met alleen een stap onder 32 rem rekende de pagina voor een plot van 254 pixels, terwijl die met tekst op 200 procent maar ongeveer 6 rem breed is.
  De twee extra breedtes, 18 en 20 rem, houden op gewone telefoons zoveel mogelijk namen.
- **Alternatieven:** de browser de namen laten meten (flikkert en werkt niet zonder JavaScript); minder stappen (op een telefoon van 360 tot 430 pixels staan er dan minder namen); container queries in em (volgen de tekst van de kaart, niet die van de lezer).
- **Nadeel:** een pagina geeft zeven sets rijen mee in plaats van drie, en de CSS heeft per stap een eigen blok.
