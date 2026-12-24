# Twee uitslagen gaan door een correctielijst goed, niet met de hand

- **Datum:** 24 november 2026
- **Besluit:** een kleine lijst in de importer (`oldSiteResultCorrections` in `old-site-result-corrections.ts`) zet de twee uitslagen tegen Ajax in 2006/07 goed, met de bron erbij (#1637): thuis op 28 oktober 2006 van 1-0 naar 0-2, en uit op 4 maart 2007 van 0-4 naar 1-0.
  - **Alleen zolang hij fout is:** een regel geldt alleen als de wedstrijd nog de foute uitslag heeft, het programma de goede uitslag heeft en de redactie de uitslag niet zette.
    Een uitslag van de redactie blijft dus staan, en een tweede run verandert niets.
  - **Waar:** de regel wordt toegepast door de programmastap (`fillFromSeasonProgramme`), die de goede uitslag al leest.
  - **`import:old-site`:** de stap `matches` maakt een uitslag van de lijst niet weer leeg, ook al heeft de kruistabel een andere (`isCorrectedResult`).
    Zonder dat leegmaken zou elke run van `import:old-site` de twee wedstrijden terugzetten naar "Uitslag onbekend", tot de volgende import van het seizoen.
  - **Controleverslag:** het deel van een seizoen meldt zo'n wedstrijd niet meer als verschil met de kruistabel, maar noemt hem apart, als gecorrigeerd, met de uitslag van de kruistabel erbij.
  - Een regel kan weg als de run op productie hem heeft gemaakt.
- **Waarom:** de lijst is zichtbaar en wordt gecontroleerd in de review, en een run op een andere database geeft hetzelfde.
- **Alternatieven:** de redactie zet ze in het beheer goed (een latere import kan het weer fout doen); een algemene regel die een uitslag uit de kruistabel mag overschrijven (vraagt een nieuw veld).
