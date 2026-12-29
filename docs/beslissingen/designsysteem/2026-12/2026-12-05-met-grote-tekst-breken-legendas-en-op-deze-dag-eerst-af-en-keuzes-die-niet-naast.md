# Met grote tekst breken legenda's en Op deze dag eerst af, en keuzes die niet naast elkaar passen staan onder elkaar

- **Datum:** 5 december 2026
- **Besluit:** dezelfde regel als in #1791: eerst afbreken, dan onder elkaar, en niets verbergen (#1793).
  - **Legenda:** een item is een inline blok tot de breedte van de regel, zonder `white-space: nowrap`.
    Past het op de regel, dan blijft het heel; anders breekt het tussen zijn woorden.
    Het item is zo breed als zijn woorden (`max-content`), tot de breedte van de legenda, en de legenda is hoogstens zo breed als haar alinea.
    Een breedte die het item zelf zoekt, telt de ruimte achter het item niet mee, en breekt een item dat nog op de regel past.
    Het pictogram en het eerste woord staan in een groep die niet afbreekt (`hf-table-legend-head`).
    Een voetnoot onder de legenda breekt af als een gewone zin.
  - **Op deze dag:** de namen van de clubs breken eerst tussen hun woorden.
    Past de uitslag dan nog niet naast het langste woord, dan staat ze rechts onder de clubs.
    De uitslag breekt nooit af, ook niet met de regel van de strafschoppen.
  - **Keuzes:** `SegmentedControl` en `SegmentedLinks` breken geen woord meer in losse letters.
    Passen de keuzes niet naast elkaar, dan zet `useSegmentedThumb` `data-stacked` op de groep, en staan ze onder elkaar, elk zo breed als de baan.
    De knop schuift dan op en neer; hij krijgt ook een hoogte en een plek in de hoogte.
    Verandert de maat van de groep of van haar plek, dan probeert de groep de keuzes eerst weer naast elkaar.
    Zonder script lopen de keuzes door op zoveel regels als nodig.
    Elke keuze is minstens zo hoog als de baan, 44 of 36 pixels.
- **Waarom:** met tekst op 200 procent maakten "doelpunten (voor–tegen)" en "punten per wedstrijd" `/wedstrijden/europa` en `/wedstrijden/historie` 81 pixels te breed op 320 en 41 op 360.
  Op `/tegenstanders` deed "punten (3 per winst, 1 per gelijkspel)" dat al met alleen de tekstafstand van WCAG 1.4.12: 34 pixels op 320 en 12 op 360, gemeten voor het issue.
  In Op deze dag liepen de namen over de uitslag, en Alle, Thuis en Uit braken met tekst op 150 procent in losse letters.
  Na de wijziging maken deze onderdelen geen pagina breder, gemeten met de tekstgrootte van de browser op 150 en 200 procent en met de tekstafstand, op 320 en 360 pixels, met de verzonnen gegevens.
- **Alternatieven:** de legenda en de tabel samen laten schuiven (de legenda hoort bij de pagina, niet bij de tabel); de uitslag inkorten of de namen afkappen (dan valt er iets weg); keuzes over twee regels laten doorlopen, ook met script (een rij van twee en een van één leest niet als één keuze); een keuzelijst in plaats van de schakelaar op een smalle plek (een tweede bediening voor dezelfde keuze).
- **Later:** zie _De keuzes van SegmentedControl en SegmentedLinks blijven één rij en schuiven zijwaarts_ (21 december 2026): bij **Keuzes** staan de keuzes niet meer onder elkaar en `data-stacked` bestaat niet meer; de rij blijft één regel en schuift.
  De rest van dit besluit blijft.
- **Later:** in de groep die niet afbreekt staan alleen nog het pictogram en de spatie; zie _In een legenda blijven alleen het icoon en de spatie bij elkaar_ (29 december 2026, #2868).
