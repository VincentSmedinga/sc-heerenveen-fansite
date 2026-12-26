# Een vraagkaart en de kaart Op deze dag zijn eigen componenten

- **Datum:** 12 november 2026
- **Besluit:** het designsysteem heeft `QuestionCard` met `QuestionCard.Grid`, en `OnThisDay` (#1151).
  - **QuestionCard:** een kaart die één link is, met een vraag, een groot getal en een korte regel.
    De link heeft de vraag, het getal en de regel samen als naam.
    De kaarten staan in een lijst met drie kolommen op een breed scherm en één op een telefoon.
  - **OnThisDay:** een warme kaart met een kop, één regel inleiding, de wedstrijden (het jaar, de clubs en de uitslag) en een link naar meer.
- **Waarom:** de zoekpagina voor wedstrijden begint met negen vragen en een kaart met de wedstrijden van vandaag in eerdere jaren, en beide komen op meer pagina's voor als de site groeit.
  `Tile` past niet voor de vraagkaart: die heeft een kop en een beschrijving, en geen groot getal.
- **Alternatieven:** de kaarten in `apps/site` houden; `Tile` met een getal in de beschrijving; `KeyFigures` (dat is geen link).
- **Later:** de tekst van de vraag is in rust onderstreept, en niet alleen zolang de kaart onder de muis staat: zie _Links in de inhoud zijn onderstreept in rust en worden onder de muis altijd dikker_ (17 november 2026).
- **Later:** zie _De uitslagen van Op deze dag hebben de kleur van de uitkomst_ (30 november 2026): de inleiding kan uit meer zinnen bestaan, en de uitslagen hebben een kleur.
- **Later:** `OnThisDay` staat op het zachte vlak in plaats van het warme (23 december 2026, #2488).
  Zo volgt de kaart _Op een zoekpagina is wat filters of een zoekveld bevat warm_: daar zijn de andere kaarten nooit warm.
- **Later:** zie _De lijsten onder De nul gehouden, een scheidsrechter en Op deze dag tonen een ShortMatch_: de regel met de clubs en de uitslag is nu het jaar en een `ShortMatch`.
