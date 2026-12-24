# De formatie staat in een keuzelijst met Anders, en de regel "Formatie: 4-3-3" leest het plakscherm met dezelfde regel

- **Datum:** 7 november 2026
- **Besluit:** bij de opstelling van elk team in het formulier van het verslag staat een keuzelijst voor de formatie, met "Geen formatie", de gebruikelijke formaties (`formationChoices`: 4-3-3, 4-4-2, 4-2-3-1, 3-5-2, 3-4-3, 4-1-4-1, 4-3-1-2, 4-4-1-1, 4-5-1, 5-3-2, 5-4-1 en 3-4-2-1) en "Anders" (#840).
  Bij "Anders" hoort een tekstveld voor een eigen formatie, dat met `formationProblem` wordt gecontroleerd.
  Het plakscherm leest een regel "Formatie: 4-3-3" onder het kopje van een team met dezelfde regel.
- **Waarom:** de lijst voorkomt tikfouten bij de formaties die bijna altijd voorkomen, en "Anders" houdt een eigen formatie mogelijk zonder een tweede regel.
- **Alternatieven:** alleen een tekstveld (elke tikfout is dan een fout); alleen de lijst (een formatie als 4-1-2-1-2 kan dan niet).
- **Keuzes bij het bouwen** (7 november 2026):
  - **Zonder JavaScript** staat het tekstveld er altijd, want de pagina kan het niet laten verschijnen; met JavaScript staat het er alleen bij de keuze "Anders" (`hidden`, pas als de pagina live is).
    Het veld telt alleen bij die keuze: bij een formatie uit de lijst, of zonder keuze, laat het formulier de tekst staan zonder hem te lezen.
  - **Een eigen formatie die eerder is opgeslagen** komt terug onder "Anders" met zijn tekst; een formatie uit de lijst komt terug als die keuze (`formationValueOf`).
  - **De fouten:** elk veld heeft zijn eigen fout, met het team in de zin: `formatie-wij` voor een keuze die niet in de lijst staat, en `formatie-wij-eigen` voor de tekst (leeg bij "Anders", of een zin van de regel).
    Het formulier slaat een formatie die niet klopt niet op, ook niet als het verslag bezig is, want de database kan hem niet bewaren.
  - **Het plakscherm:** een regel "Formatie: ..." staat bij het kopje waaronder hij staat, of bij onze kant als hij boven het eerste kopje staat.
    Een waarde die de regel afkeurt, is een regel onder "Niet gelezen" met de zin van de regel, en geen stille keuze; een tweede formatie voor dezelfde kant ook.
    Een formatie van de lijst komt in het formulier als die keuze, een andere als "Anders" met zijn tekst.
