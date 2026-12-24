# Een rij van een tabel om in te vullen kan op één regel staan

- **Datum:** 19 december 2026
- **Besluit:** `InputTable` krijgt een compacte vorm die je per tabel aanzet, met `oneLine` (#2217).
  Zonder die keuze verandert er niets.
  - **De grens:** `short` (een rij met een paar velden) staat vanaf 28 rem op één regel, `long` vanaf 48 rem, naar de breedte van de tabel zelf.
  - **De namen:** de kolomnamen staan één keer boven de rijen, alleen voor het oog (`aria-hidden`).
    Elk veld houdt zijn eigen label met de rij erin, dat op één regel alleen voor een schermlezer is, behalve bij een gedeelde plek.
  - **Gedeelde plek:** een kolom met `shared` heeft geen eigen plek en geen naam erboven; haar veld deelt de plek van de kolom ernaast.
    Zo'n veld houdt ook op één regel zijn zichtbare label (WCAG 3.3.2), dus die rij is hoger dan de andere.
    Zo is er bij "Andere speler" plaats voor het rugnummer en de naam.
    Elk van die velden houdt zijn eigen naam voor een schermlezer, en zijn foutmelding begint met de naam van de kolom.
    Een ander verborgen veld houdt zijn plek, zodat de kolommen onder hun namen blijven.
  - **Fouten:** een fout staat boven haar rij, ook in het blok, en beschrijft het veld met `aria-describedby`.
    `Field` en `RadioGroup` krijgen daarvoor `errorId`, voor een melding die ergens anders staat.
  - **De namen boven de kolommen:** klein, halfvet als een kolomkop van een tabel, en een lange naam boven een smalle kolom, zoals "Blessuretijd", breekt af met een koppelteken.
  - **Smal:** een blok per rij met zichtbare labels en een lijn tussen de rijen, zonder kader.
    Bij `short` staat het nummer naast het eerste veld en staan de knoppen naast de keuze van een paar woorden.
- **Waarom:** de labels bij elke rij maken een lijst van 25 spelers twee tot drie keer zo hoog.
- **Nadeel:** in een smalle kolom worden lange namen op één regel afgebroken met een beletselteken.
  De twee grenzen hebben dezelfde regels in `input-table.css`, omdat een container query geen eigen eigenschap aanneemt; een test houdt ze gelijk.
- **Alternatieven:** de vorm voor elke tabel veranderen (raakt formulieren waar niets mis is); een nieuw onderdeel (twee tabellen om bij te houden); de foutmelding twee keer in de pagina zetten, zichtbaar boven de rij en verborgen bij het veld.
- **Later:** zie _De velden van een gedeelde kolom staan op een tweede regel_.
