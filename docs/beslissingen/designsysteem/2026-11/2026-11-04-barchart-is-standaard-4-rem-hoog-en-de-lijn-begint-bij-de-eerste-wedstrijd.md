# `BarChart` is standaard 4 rem hoog, en de lijn begint bij de eerste wedstrijd

- **Datum:** 4 november 2026
- **Besluit:** `BarChart` is overal 4 rem hoog, ook als de grafiek ruimte heeft; dat was 4,5 rem, en 6 rem met ruimte (#718).
  De cijfers aan de zijkant en de bredere ruimte om de staafjes blijven bij een brede grafiek.
  De lijn van `FormChart` begint bij de eerste wedstrijd en middelt over de wedstrijden die er zijn, hoogstens 5, met `runningAverage`, zoals `FormTimeline`.
  De zin onder de grafiek noemt hoeveel wedstrijden het gemiddelde telt ("in de laatste 3 wedstrijden"), en "De lijn begint bij de eerste wedstrijd." staat er alleen zolang er niets is gespeeld.
- **Waarom:** de projecteigenaar wil dat de grafieken van het seizoen en van de club even hoog zijn en dat elke gespeelde wedstrijd een punt op de lijn heeft.
  Een prop voor de hoogte (`size="small"`, die in dit werk even bestond) is er dan niet meer nodig.
- **Voorlopig:** de projecteigenaar noemde dit "voor nu"; een andere hoogte voor een brede grafiek komt terug als er een reden is.
- **Nadeel:** de eerste punten van de lijn middelen over weinig wedstrijden en springen meer.
- **Alternatieven:** de hoogte als prop (`size`) naast een standaard van 6 rem; de lijn laten wachten op vijf wedstrijden (de vorm die er was, met "De lijn begint na 5 wedstrijden.").
- **Later:** vervangt "van wedstrijd 5 af" in _De lijn is het gemiddelde over de laatste 5 wedstrijden, als vloeiende kromme_ (27 oktober 2026).
