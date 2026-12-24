# CI meet of een pagina met grote tekst opzij schuift

- **Datum:** 30 november 2026
- **Besluit:** de controle van de pagina's meet ook met tekst op 200 procent en met de tekstafstand (#1795).
  Op overlap let een mens.
- **Waarom:** het kost wat tijd in CI en niets van het verbruik van agents.
  Overlap vindt een programma niet betrouwbaar.
- **Alternatieven:** een vaste stap in de eindcontrole van de builder (kost elke keer verbruik en hangt van discipline af), of allebei.
- **Keuzes bij het bouwen** (13 december 2026):
  - `checkPage` zet de tekstgrootte met `Page.setFontSizes` op de geladen pagina, zonder haar opnieuw te laden.
    Grenzen in media queries en container queries in `rem` bewegen dan op dezelfde manier mee als bij een verse pagina.
    Opnieuw laden zou de stand van een pagina na een formulier wissen.
  - De drie metingen op 320 pixels staan los van elkaar en melden elk een eigen regel.
    Daarna staan de tekstgrootte en de tekstafstand weer zoals ze waren.
  - Voor elke meting maakt de controle lopende CSS-overgangen af, en meet ze waar de pagina uitkomt.
    Zonder dat was de knop van een schakelaar nog onderweg naar zijn nieuwe plek, en leken vier pagina's 22 tot 27 pixels te breed.
  - Het beheer herkent de controle aan het pad `/beheer`.
    Alle andere pagina's die `checkPage` ziet, ook in de andere tests van de site, meet ze mee.
    In 31 aanroepen in de tests van Fans doet de test niets met de uitkomst: daar faalt nog niets.
