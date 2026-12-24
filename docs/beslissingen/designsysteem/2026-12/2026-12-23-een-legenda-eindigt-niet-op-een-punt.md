# Een legenda eindigt niet op een punt

- **Datum:** 23 december 2026
- **Besluit:** geen legenda eindigt op een punt, nergens op de site.
  - Een zin die erop volgt, begint op een eigen regel en houdt zijn punt.
    De legenda is daarvoor een blok (`.hf-table-legend`), dus een pagina zet de zin er gewoon achter.
  - Letters en andere tekens, zoals "W wedstrijden", "Resultaat:" en de "!" van een opvallende uitslag, zijn items van dezelfde legenda als de pictogrammen (`{ abbreviation, name }`), zonder "·" en zonder punten ertussen.
- **Waarom:** sommige legenda's hadden een punt en andere niet, en de projecteigenaar wil er geen.
  Op een eigen regel lopen de legenda en de zin niet in elkaar over, en een schermlezer hoort een pauze.
- **Alternatieven:** de punt overal (sommige legenda's kregen er dan een zonder zin erachter); de zin achter de legenda zonder punt (dan lopen ze in elkaar over); de letters als losse tekst met "·" naast de pictogrammen houden (een blok zet de pictogrammen dan op een eigen regel achter een los "·").
- **Keuzes bij het bouwen:**
  - De optie `fullStop` van `tableLegend` is weg: haar laatste gebruiker verdween met #2474.
  - De legenda's met letters boven en onder de cijfers van de fans en de tabellen in Beheer zijn ook items van `tableLegend`.
  - Uitleg in hele zinnen houdt haar punt: die van het veld per seizoen, en die onder de grafieken over een selectie die waarschijnlijk niet compleet is.
