# Het lopende seizoen toont zijn uitslagen ook in een kaart per competitie

- **Datum:** 3 november 2026
- **Besluit:** op `/wedstrijden` is de kaart Uitslagen van het lopende seizoen verdeeld in een kaart per competitie met een uitslag, zoals die van een afgelopen seizoen: Eredivisie, KNVB Beker en Play-offs Conference League, met dezelfde koppen en ankers en een eigen legenda per kaart (#665).
  Binnen een kaart staat de nieuwste uitslag bovenaan, want het lopende seizoen volgt het nieuws; een afgelopen seizoen blijft van oud naar nieuw.
  Een competitie krijgt een kaart bij haar eerste uitslag.
  Zonder uitslagen is er één kaart "Uitslagen" met zijn zin.
  - **Programma** blijft één kaart met alle competities op datum, met de competitie in elke regel.
  - **De balk "Op deze pagina:"** heeft een link per kaart (Programma, de kaarten met uitslagen, Stand, Hoe vaak welke uitslag, Hoofdtrainer).
    **Later:** de link naar Hoe vaak welke uitslag staat sinds 6 november 2026 in de balk van Cijfers (zie _Een kaart die een telling van meer wedstrijden is, staat op Cijfers, en de schakelaar staat bovenaan de hoofdkolom_ in `site/`).
    Het anker `uitslagen` zit op de kaart Eredivisie, en daar staat ook de link "Het verloop van het seizoen".
  - **In de code:** `resultsPerCompetition` en `resultsCardsOf` kennen het lopende seizoen niet meer apart; `resultsOfSeason` bepaalt alleen de volgorde.
    De ankers `uitslagen-knvb-beker` en `uitslagen-play-offs` staan nu ook voor `/wedstrijden` in `src/anchors.ts`.
- **Waarom:** wie de beker of de competitie zoekt, vindt ze apart, en het lopende seizoen werkt nu net als een afgelopen seizoen.
- **Alternatieven:** één kaart houden voor het lopende seizoen (twee soorten pagina's); vijf uitslagen per kaart nu al (dat is #516, dat later komt en dan opnieuw bekeken wordt voor kaarten per competitie).
