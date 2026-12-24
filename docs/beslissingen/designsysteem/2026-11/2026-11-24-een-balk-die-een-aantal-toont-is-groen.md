# Een balk die een aantal toont is groen

- **Datum:** 24 november 2026
- **Besluit:** een balk die een aantal toont is groen: `--hf-colour-outcome-win` op 70%, de toon `plain` van `chart.css`.
  `Bar`, `BarList` en de staven van `BarChart` gebruiken die toon, zonder een prop `tone` erbij.
  Het token `--hf-colour-chart-bar` is vervallen (#1606).
- **Waarom:** het groen was al de kleur van de tabelbalken, en 70% haalt op elk vlak 3:1 of meer.
  Eén kleur voor een aantal maakt het blauw van de kaarten en het groen van de tabellen weer één regel, zonder nieuw token.
- **Later:** zie _De grafieken van een speler_ in `site/`, dat het blauw koos.
- **Alternatieven:** het blauw voor alle aantallen (dan veranderen de tabelbalken); volle sterkte van het groen; een nieuw token voor een aantal naast het groen van een winst; een prop `tone`.
