# `FormTimeline` zet uitslagen op een as van jaren, met `BarChart` en eigen labels

- **Datum:** 4 november 2026
- **Besluit:** er komt een onderdeel `FormTimeline` (map `form-timeline/`, naast `form-chart/`), geen variant van `FormChart` (#718).
  Het zet `BarChart`, `BarChart.Trend` en de sleutel samen, en weet niets van wedstrijden of seizoenen: het krijgt per plek een uitslag of niets (`results`), het jaar van de eerste plek (`firstYear`), hoeveel plekken bij één jaar horen (`placesPerYear`, standaard 2), het hoogste aantal uitslagen waarover de lijn middelt (`window`, standaard 4; elke uitslag heeft een punt, via `runningAverage` naast `movingAverage`) en de teksten (`title` en `scope`).
  - **`BarChart`** zet labels onder de plekken die de pagina kiest met `axis.labels`, een lijst van een plek en een tekst, in plaats van de vaste telling van `axisLabels`.
    Zonder die prop verandert niets aan de bestaande grafieken (zie _`BarChart` is standaard 4 rem hoog, en de lijn begint bij de eerste wedstrijd_ voor de hoogte).
  - **De labels:** `FormTimeline` zet een label onder het eerste jaar en daarna onder elk `labelEvery`-de jaar (standaard 5), in het midden onder de plekken van dat jaar, als de laatste twee cijfers ("90", "95", "00"; met 5 vanaf 2010: "10", "15", "20").
  - **De sleutel** (W winst (3 punten), G gelijk (1), V verlies (0)) staat in `FormKey`, een deel dat `FormChart` en `FormTimeline` delen en dat de woorden uit `tableColumns` haalt.
    **Later:** zie _`FormChart` krijgt de punten voor winst als eigenschap_ (1 december 2026): in `FormChart` kan de sleutel "W winst (2 punten)" zeggen.
    Het wordt niet los geëxporteerd en neemt een tekst mee in dezelfde alinea (`children`).
  - **Geen zin over de lijn:** de lijn is een hulp voor het oog, en de tekst na de sleutel (`scope`, in dezelfde alinea) zegt wat meetelt, zoals de competitie; het onderdeel noemt het laatste punt niet.
    De zin over de lijn van `FormChart` blijft, want daar is de lijn het kerngetal van de kaart.
- **Waarom:** de rij "Vorm", het aantal wedstrijden van het seizoen en het venster van 5 van `FormChart` passen niet bij een as van jaren; een variant met drie uitzonderingen zou een tweede onderdeel in één zijn.
  De delen die wel gelijk zijn (de staafjes, de lijn, de sleutel en de woorden) worden hergebruikt, niet gekopieerd.
- **Alternatieven:** een prop op `FormChart` voor de tijdas (de helft van de props geldt dan alleen voor één van de twee); een eigen grafiek zonder `BarChart` (dubbele code voor de staafjes en de lijn).
