# De importer past een datum in dezelfde ronde aan, houdt één speler per persoon en laat gekoppelde doelpunten staan

- **Datum:** 24 november 2026
- **Besluit:** drie gaten van de vijf importissues van 24 november 2026 (#1621, #1622, #1623, #1631, #1637) gaan dicht (#1639).
  - **Datum:** de tak van `importOldSiteMatches` voor een uitslag die we bewaren (die van Wikipedia of de gecorrigeerde) schrijft `dateText`, `kickoffAt` en `matchDate` weg zodra ze verschillen, ook binnen dezelfde ronde.
    Een wedstrijd waarvan de redactie de aftrap bewerkte of overnam (`kickoffEdited`, `takenOver`) houdt zijn aftrap.
    Zo staat Heracles Almelo thuis in 2006/07 op 26 januari 2007, en vult het seizoensprogramma er 5-1 met doelpunten in.
  - **Eén rij per persoon en seizoen:** de stap `spelers` zoekt de rij van een speler (`oldSitePlayerRows`) op seizoen en naam, en daarna op elke andere schrijfwijze van dezelfde rij: de gekozen schrijfwijze uit `oldSiteNameCorrections` en de namen van de persoon van die rij (uit `persons` en uit zijn andere rijen).
    Past een schrijfwijze op meer dan één rij, dan telt hij niet.
    De letters `ø`, `đ` en `ł` tellen als `o`, `d` en `l`, omdat de sleutel alleen accenten haalt.
    De stappen `doelpunten`, `opstellingen` en `cijfers` vinden de rij op dezelfde manier.
    Een rij van een eerdere run met bron `verslag`, zonder pagina, waarvan de naam een naam van precies één andere rij van het seizoen is, gaat erin op (`mergePlayerInto`), met zijn persoon als die geen artikel heeft en niet van de redactie is (`mergeEditorsPersonInto`).
  - **Doelpunt met `wikipedia_page`:** de stap `doelpunten tegen ons` laat een doelpunt met een `wikipedia_page` met rust: geen link weg, geen nieuwe link.
    Het seizoensprogramma geeft zo'n doelpunt zijn persoon terug als die ontbreekt: de import van 2006/07 (`import:season`) koppelt de doelpunten met een pagina aan de persoon van die pagina.
  - **Een tweede run verandert niets, als test:** elke van de drie stappen heeft een test die twee keer draait en de tweede keer 0 nieuw en 0 bijgewerkt verwacht; voor `spelers` met een rij onder een andere spelling tussen de twee runs.
- **Waarom:** de ronde als voorwaarde voor een datum was toeval.
  `mergeDoublePlayers` houdt de rij van de betere bron en dezelfde persoon; de stap moet dezelfde keuze maken, anders maakt hij elke run een nieuwe rij.
  "Een tweede run verandert niets" was drie keer een belofte en hield op acceptatie twee keer niet.
- **Eigen keuze bij het bouwen:** de koppeling van de zeven doelpunten zit in de stap van het seizoensprogramma, omdat de doelpunten daar al een pagina hadden en de stap `doelpunten tegen ons` ze niet meer aanraakt.
  Een rij met bron `verslag` die al onder een andere spelling bestond, krijgt de gekozen schrijfwijze (hij wordt hernoemd), in plaats van dat er een nieuwe rij komt die daarna samengevoegd wordt.
- **Alternatieven:** de rij op acceptatie met de hand aanpassen (laat hetzelfde gat voor de volgende correctie); alleen deze ene naam in `oldSiteNameCorrections` zetten (de volgende speler met een andere spelling herhaalt het); de stap `doelpunten tegen ons` zelf op `wikipedia_page` laten koppelen (meer code, twee plekken die koppelen).
- **Later:** de opgeslagen bron `verslag` heet sinds 30 december 2026 `wedstrijdgegevens` (#2940).
  Zie _Ook opgeslagen waarden die niemand ziet, krijgen de nieuwe naam_.
