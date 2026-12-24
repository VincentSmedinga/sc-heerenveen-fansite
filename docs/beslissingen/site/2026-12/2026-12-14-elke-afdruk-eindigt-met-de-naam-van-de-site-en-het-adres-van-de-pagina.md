# Elke afdruk eindigt met de naam van de site en het adres van de pagina

- **Datum:** 14 december 2026
- **Besluit:** onderaan elke afdruk staat één regel met de naam van de site en het adres van de pagina (#2114).
  - **Het adres:** zoals het in de adresbalk staat, met het gekozen seizoen en de gekozen competitie.
    De browser leest het op het moment van afdrukken (`beforeprint`), dus het klopt ook na een klik binnen de site.
  - **Codes uit een mail:** `token`, `code` en `ref` gaan niet mee.
    Ook niet als ze in een terugadres zitten, zoals in `?terug=` bij het inloggen.
    Een nieuwe parameter met zo'n code komt in de lijst in `apps/site/src/PrintSource.tsx`.
  - **Zonder JavaScript:** alleen de naam van de site.
  - **Bij elkaar:** de footer breekt niet over twee vellen, zodat het adres niet alleen op een vel staat.
  - **Op het scherm:** niet te zien, en een schermlezer leest de regel niet voor (`hf-print-only`).
  - Er staan geen datum en paginanummers bij: die zet de browser.
  - De pagina's voor geen internet en voor een storing horen niet bij de site in Next.js en hebben de regel niet.
- **Waarom:** een los vel of een doorgestuurde pdf moet te herleiden zijn.
- **Nadeel:** een nieuwe parameter met een geheime code staat op papier tot hij in de lijst komt.
- **Alternatieven:** vertrouwen op de voettekst van de browser (die staat niet altijd aan); ook de datum afdrukken; alleen bekende parameters meenemen (dan verdwijnt een nieuwe keuze ongemerkt van papier).
