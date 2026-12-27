# Historie toont de zegereeksen: het record met zijn naaste belager

- **Datum:** 7 december 2026
- **Besluit:** Historie krijgt de kaart "Zegereeksen" (anker `zegereeksen`), onder Mijlpalen en boven de kaart met de link naar Records (#2013).
  Ze toont het record van de overwinningen op rij met zijn naaste belager.
  Dat zijn alle reeksen zo lang als de langste, en als die alleen staat ook de reeksen van de lengte daarna.
  Even lange reeksen staan er allemaal in, de nieuwste eerst.
  Een reeks is minstens twee overwinningen op rij, en de wedstrijden staan achter een knop die dicht is als de pagina laadt.
  De kaart volgt de keuze van de pagina, en een zege na strafschoppen telt mee.
  Een reeks die eindigt met de laatste gespeelde wedstrijd van de keuze, krijgt het label "Loopt nog".
  Zonder twee overwinningen op rij is er geen kaart.
- **Waarom:** een reeks overwinningen over alle seizoenen stond nergens.
  Records heeft alleen de reeksen zonder nederlaag en zonder zege, en Reeksen telt per seizoen.
  Met de belager zie je hoe dicht een reeks bij het record kwam.
  Als je alle even lange reeksen toont, hoef je niet te kiezen wie het record "heeft".
- **Alternatieven:** alleen het record, met zijn wedstrijden altijd open; een top 5 met de reeksen even lang als de vijfde; alle zes soorten reeksen van alle seizoenen; bij even lange reeksen alleen de oudste, zoals Records; altijd alle wedstrijden tellen, of altijd alleen de competitie; zichtbare koppen van de kolommen.
- **Keuzes bij het bouwen** (7 december 2026):
  - Twee seizoenen na elkaar heten "Seizoenen 2002/03 en 2003/04.".
    Liggen er seizoenen tussen, ook seizoenen zonder wedstrijd van de keuze, dan is het "Seizoenen 1997/98 tot 2000/01.".
  - Kan de site de pagina's van de wedstrijden van de reeksen niet lezen, dan laat Historie de kaart weg en schrijft de fout in het log, zoals bij Mijlpalen.
  - De rechterkolom heet voor een schermlezer nu ook naar de zegereeksen: "De hoofdtrainers, de competities, de mijlpalen, de zegereeksen en de records".
  - Een zege na strafschoppen staat in de lijst zoals bij de wedstrijden zonder tegendoelpunt: "1–1 (4–3 n.s.)", met de woorden voor een schermlezer.
    Zo leest ze niet als een gelijkspel, zoals _Verlenging en strafschoppen worden bewaard en getoond_ wil.
    Staat er zo'n zege in de kaart, dan zegt een regel onder de tabel "n.s. na strafschoppen".
- **Later:** zie _Per competitie en Zegereeksen staan op Historie onder De seizoenen_ (8 december 2026, #2016): de kaart staat nu in de linkerkolom, onder Per competitie, en de rechterkolom noemt haar niet meer.
- **Later:** zie _Elke uitslag van een wedstrijd noemt de thuisclub eerst_ in `designsysteem/` (22 december 2026): elke zege noemt de thuisclub eerst, ook bij strafschoppen (#2374).
  De regel eronder zegt al "uit", dus die komt er niet nog eens bij.
- **Later:** zie _Een wedstrijd als detail van een regel is een `ShortMatch`, altijd met "thuis" of "uit"_ (25 december 2026, #2643): een zege is een `ShortMatch`, en "thuis" of "uit" staat daarin in plaats van in de grijze regel.
- **Later:** zie _Records is een eigen pagina onder Wedstrijden_ en de beslissingen erbij (26 december 2026): de kaart Zegereeksen is met de langste reeksen zonder nederlaag en zonder zege de kaart Reeksen op Records, en de kaart met de link naar Records vervalt (#2702).
