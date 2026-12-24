# Een speler uit de selectie met een rugnummer krijgt in het verslag altijd dat nummer

- **Datum:** 7 december 2026
- **Besluit:** een speler uit de selectie met een rugnummer op de dag van de wedstrijd krijgt in het verslag altijd dat nummer (#1996).
  Zijn cel in de kolom Rugnummer blijft leeg, want de keuzelijst Speler toont het nummer al.
  Het veld staat alleen bij Andere speler, bij een speler uit de selectie zonder nummer op die dag en bij elke speler van de tegenstander.
  - **Het formulier:** `showsShirtNumber` in `apps/site/src/beheer/report-fields.ts` zegt of een rij het veld heeft.
    Een rij zonder gekozen speler heeft het nog niet.
    Het veld verschijnt en verdwijnt met de keuze, zoals het veld Naam van de andere speler, en zonder JavaScript na een knop of opslaan.
    Een verborgen veld wordt niet meegestuurd.
    Daarom leest `valuesOfReport` bij zo'n speler ook geen nummer uit een opgeslagen verslag, zodat het formulier zonder wijziging geen bewaarde invoer maakt.
  - **Opslaan:** `checkReportForm` geeft zo'n speler het nummer van `squadShirtNumberOf`, het nummer van de dag (`shirtNumberOn`).
    Een nummer dat het verzoek toch meestuurt, telt niet, en een opgeslagen verslag met een ander nummer krijgt bij het volgende opslaan het nummer van de selectie.
    De voorvertoning rekent op dezelfde manier.
  - **De melding vervalt:** de waarschuwing voor een nummer dat afwijkt van de selectie is weg, met de plek in het formulier voor meldingen bij een veld.
  - **De focus:** een nieuwe rij van onze opstelling, of de rij die de plaats van een weggehaalde inneemt, krijgt de focus op de keuzelijst Speler, want het veld Rugnummer is er niet altijd.
    Staat een nummer twee keer in het team en heeft de rij geen veld, dan staat de fout bij de keuzelijst Speler.
  - **Plakken:** een geplakt nummer vindt de speler nog steeds; daarna slaat het verslag het nummer van de selectie op.
  - **Wat blijft:** `match_appearances.shirt_number`, dat de wedstrijdpagina en het veld lezen, en de wissel van een nummer via Vorig rugnummer in Beheer > Spelers.
- **Waarom:** het nummer staat al in de selectie en in de keuzelijst.
  In de 395 opstellingsregels van 2025/26 en 2026/27 kwam geen enkel nummer voor dat afweek van de selectie op die dag.
  Een echte wissel van nummer loopt via Vorig rugnummer.
- **Alternatieven:** het nummer als tekst in de kolom (dubbel met de keuzelijst); het nummer als tekst met een knop voor een ander nummer in deze wedstrijd (een extra knop in elke rij voor iets wat niet voorkomt); het veld houden en altijd vooraf invullen (het veld blijft, met het werk en de twijfel).
