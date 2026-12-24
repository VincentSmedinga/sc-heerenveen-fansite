# Staafjes en lijn zijn algemene onderdelen, de grafiek van het seizoen zet ze samen

- **Datum:** 27 oktober 2026
- **Besluit:** `BarChart`, `BarChart.Trend` en `MarkRow` zijn algemeen en weten niets van voetbal.
  `FormChart` is de voetbalversie en zet ze samen met hulpfuncties voor punten, tonen en het voortschrijdend gemiddelde.
  De tonen `positive`, `neutral` en `negative` horen bij de groep van de grafieken.
- **Waarom:** de eigenaar wil geleidelijk een samenhangende bibliotheek voor datavisualisatie.
  Een staafje en een lijn komen terug bij doelpunten per wedstrijd en bij andere cijfers, en de kleuren en maten horen dan overal gelijk te zijn.
- **Hoe:** de gedeelde delen staan in `components/chart/` (de tonen, `chart.css` met de kleur en de sterkte van een toon, en `movingAverage` en `monotonePath`).
  `bar-chart/`, `mark-row/` en `form-chart/` hebben elk hun eigen map, naast `donut-chart/`.
  De lijn krijgt de schaal van de grafiek van `BarChart`, die haar `max` doorgeeft aan een `BarChart.Trend` die als kind staat.
  Een context kan niet, omdat de onderdelen servercomponenten blijven.
- **Alternatieven:** één `FormChart` met alles erin (sneller, maar de volgende grafiek begint opnieuw).
  Of de onderdelen eerst en `FormChart` later, wat de onderdelen alleen met losse verhalen test.
- **Later:** zie _`FormTimeline` zet uitslagen op een as van jaren, met `BarChart` en eigen labels_ (4 november 2026).
  `form-timeline/` staat naast `form-chart/`, en `BarChart` kent nu `axis.labels`.
