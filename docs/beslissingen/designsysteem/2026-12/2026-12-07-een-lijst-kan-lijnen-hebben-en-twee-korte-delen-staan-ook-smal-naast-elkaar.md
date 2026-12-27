# Een lijst kan lijnen hebben, en twee korte delen staan ook smal naast elkaar

- **Datum:** 7 december 2026
- **Besluit:** twee nieuwe eigenschappen op bestaande onderdelen, voor de lijsten Thuis en Uit van De nul gehouden (#2002).
  - `List` met `lines` heeft een dunne lijn boven elk item, met de kleine ruimte en zonder opsommingsteken of inspringing.
    De lijn en de ruimte staan in `row-lines.css`, bij de andere dichte rijen.
  - `CardColumns` met `compact` zet twee delen al naast elkaar vanaf 16rem in plaats van 28rem, met de middelste ruimte ertussen.
    De breedte telt in rem, dus bij grote tekst staan de delen weer onder elkaar.
- **Waarom:** de projecteigenaar wil de wedstrijden als rijen met lijnen, zoals in een tabel, en Thuis en Uit naast elkaar, ook in de smalle zijkolom van Spelers (ongeveer 18rem breed) en op een telefoon van 390 pixels.
  Een lijst met lijnen kon alleen met een onderdeel als `ShortFact`, dat de tekst vet zet en geen tweede alinea toelaat.
- **Alternatieven:** een nieuw onderdeel voor de lijsten van De nul gehouden (het issue vraagt er geen); `List` met `columns` (één lijst in twee kolommen, zonder de koppen Thuis en Uit); twee tabellen naast elkaar (een tweede regel onder een link past niet in een cel).
- **Later:** zie _De nul gehouden is een lijst met thuis of uit op de regel_ (24 december 2026, #2546): De nul gehouden heeft geen twee delen meer.
- **Later:** sinds 28 december 2026 begint zo een lijst onder haar eigen kop zonder lijn, behalve met kolommen of delen naast elkaar; zie _Een lijst onder haar eigen kop of term begint zonder lijn_ (#2799).
