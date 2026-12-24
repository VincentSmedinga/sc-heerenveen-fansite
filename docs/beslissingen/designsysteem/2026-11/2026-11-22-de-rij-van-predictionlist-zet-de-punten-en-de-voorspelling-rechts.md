# De rij van PredictionList zet de punten en de voorspelling rechts

- **Datum:** 22 november 2026
- **Besluit:** een rij van `PredictionList` heeft twee regels links en een kolom rechts (#1559).
  - Links staat een echte `Match`, zoals de rest van de site wedstrijden toont: de competitie, de speelronde en de dag, de clubs met de uitslag in de kleur van de uitkomst voor sc Heerenveen (groen, rood of grijs), en voor een gespeelde wedstrijd de link naar het verslag.
    "Nog niet gespeeld" vervalt, want een rij zonder punten zegt dat al.
    Een wedstrijd die bezig is zegt "Bezig" als regel van de `Match`; een afgelaste of uitgestelde wedstrijd zegt "Geannuleerd" of "Uitgesteld", zoals elke `Match`.
  - Rechts staat bij een gespeelde wedstrijd het aantal punten als getal in `--hf-figure-large-font-size` met "punt" of "punten" erachter, en daaronder de voorspelling als "3–4 (1–2)" in kleine tekst.
    Zonder punten staat alleen de voorspelling rechts, in de maat van een kop van een kaart, met de eindstand zwaarder dan de ruststand.
    Niets rechts breekt over twee regels.
  - Een keuze zonder score, zoals de vier spelers van Fjouwer, is een regel tekst (`prediction` als tekst): die staat klein onder de `Match` en heeft geen kleuren.
  - Er wordt niets ingekort: een lange clubnaam breekt over meer regels, zoals in elke `Match`.
  - Bij een gespeelde wedstrijd is het deel van de voorspelling dat punten opleverde groen en het deel dat niets opleverde rood, eind en rust apart, met een vinkje of een kruisje voor het oog.
    De kleuren zijn twee nieuwe tokens, `--hf-colour-text-positive` en `--hf-colour-text-negative` (stap 800 in licht, stap 300 in donker), die 4,5:1 halen op de vlakken.
  - Een schermlezer hoort "Jouw voorspelling: eind 3–4, goed, rust 1–2, fout" in verborgen tekst, en de zichtbare "3–4 (1–2)" is voor schermlezers verborgen.
    De punten zijn gewone tekst met hun eenheid.
- **Waarom:** het getal is wat een fan zoekt, en de status brak rechts over twee regels en nam de plek van wat belangrijk is.
  Kleur is nooit het enige teken (docs/toegankelijkheid.md), en de haakjes lezen een schermlezer niet als ruststand.
- **Alternatieven:** een eigen regel met de clubs en een ongekleurde uitslag (de projecteigenaar wil overal `Match`, dus ook de kleur van de uitslag); de clubnamen inkorten met een weglatingsteken (de projecteigenaar wil nooit afgekapte tekst); de punten op de metaregel en alleen de voorspelling rechts; de status rechts laten staan; een `aria-label` op een gewone `span` voor de voorspelling (wordt niet overal voorgelezen); een eigen pictogram voor het vinkje en het kruisje (een teken in de tekst volstaat, en het is voor schermlezers verborgen).
- **Later:** zie _Een groot getal heeft een van drie maten, en `MatchHeader` blijft op Kop 1_: zonder punten staat de voorspelling in de grote maat van een getal, niet in de maat van een kop, en de punten en de eindstand zijn op het gewicht van een getal.
- **Later:** (26 november 2026, #1686) met weinig ruimte staan de punten en de voorspelling onder de wedstrijd en mag die regel wel afbreken (zie _PredictionList zet bij weinig ruimte de voorspelling onder de wedstrijd_).
