# Een seizoen dat je kiest voor het script draait, opent ook

- **Datum:** 26 december 2026
- **Besluit:** de seizoenkiezer en de knoppen boven de kolommen werken ook goed als het script nog niet draait (#2658).
  - In de HTML van de server staat in het formulier van `SeasonPicker` een klein script (`recordEarlyChoice`).
    Het onthoudt op de lijst wat de bezoeker deed: een keuze die het formulier opstuurt, of een keuze met een toets die nog op Enter wacht.
  - Het script koppelt ook de regel "De pagina wisselt direct van seizoen" aan de lijst, want ook een vroege keuze wisselt de pagina (WCAG 3.2.2).
    Zonder JavaScript hangt de regel niet aan de lijst en is hij verborgen.
  - Start de kiezer, dan stuurt hij een gemaakte keuze op.
    Een keuze met een toets blijft staan tot Enter.
    Elk ander seizoen dat de lijst dan toont, zet hij terug naar dat van de pagina.
  - Komt een pagina terug uit de cache voor vooruit en terug, dan toont de lijst weer het seizoen van de pagina.
  - `SortableDataTable` met groepen stuurt de rij knoppen mee van de server.
    Waar JavaScript aanstaat, houdt de CSS de plaats van de rij vrij, maar de knoppen zijn onzichtbaar tot ze werken (`visibility: hidden`), en de andere groepen kolommen zijn meteen weg.
- **Waarom:** alleen kijken of de lijst een ander seizoen toont dan de pagina, is niet genoeg.
  Een browser kan de lijst na de terugknop of na opnieuw laden zelf invullen, en dan zou de bezoeker van de pagina worden gegooid.
  Zo'n invullen geeft geen `change`, een keuze van de bezoeker wel.
  En alleen zo weet de kiezer of een keuze met een toets is gemaakt, die op Enter moet wachten (WCAG 3.2.2).
- **Alternatieven:** naar de soort navigatie kijken (`performance.getEntriesByType('navigation')`): dan gaat een vroege keuze na opnieuw laden verloren, en een keuze met een toets is niet te herkennen; kijken of de lijst de focus heeft: na een keuze met de muis heeft hij die ook.
- **Nadeel:** het script staat als tekst in het designsysteem, naast dezelfde regels in `SeasonPicker`.
  De Content-Security-Policy van de site staat het nu toe met `'unsafe-inline'`; verdwijnt dat, dan heeft dit script een hash nodig.
  Komt het script van de site niet aan terwijl JavaScript aanstaat, dan zijn de kolommen van de andere groepen niet te bereiken.
