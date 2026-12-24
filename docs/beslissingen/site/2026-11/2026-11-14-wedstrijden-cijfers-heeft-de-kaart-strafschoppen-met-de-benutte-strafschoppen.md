# Wedstrijden · Cijfers heeft de kaart Strafschoppen, met de benutte strafschoppen voor en tegen ons

- **Datum:** 14 november 2026
- **Besluit:** in de groep Doelpunten staat, na De nul gehouden, de kaart Strafschoppen, op het zachte vlak, bij een seizoen en bij alle seizoenen.
  De kaart toont twee getallen, "Voor ons, benut" en "Tegen ons, benut", als een lijst met de naam in stille tekst boven het getal, zoals bij Uitersten.
  - **Wat telt:** de doelpunten die uit een strafschop kwamen (`penalty`), in de gespeelde wedstrijden van de gekozen competitie waarvan we de doelpunten kennen (`matchPenaltiesOf`).
    Welke kant het is, zegt `ours`.
    Zo telt de kaart voor ons hetzelfde als Bijzondere doelpunten en Strafschoppen benut op Spelers · Cijfers, en een test controleert dat de twee overeenkomen.
  - **Een strafschoppenserie** na een verlenging is geen strafschop in de wedstrijd: de schoten staan niet bij de doelpunten en tellen dus niet mee.
  - **Gemist en gestopt:** die kennen we niet, tot #408 ze importeert.
    Een regel onder de kaart zegt dat we alleen de benutte strafschoppen kennen, en een tweede regel zegt op hoeveel wedstrijden de getallen rusten ("Op basis van …", `basisOf`).
  - **Zonder strafschoppen** in het bereik staat er "Geen strafschoppen" in plaats van de lijst, en de kaart blijft staan.
  - **Het ontwerp** laat de kaart in het zachte vlak zien met twee regels; de kaart heeft de regel over de benutte strafschoppen en de regel "Op basis van" erbij, die het ontwerp niet toont.
- **Waarom:** supporters willen weten hoeveel strafschoppen we kregen en tegen kregen, en uit de doelpunten weten we welke uit een strafschop kwamen.
- **Alternatieven:** de strafschoppen van een strafschoppenserie meetellen; wachten tot #408 de gemiste strafschoppen heeft; een tabel in plaats van een lijst.
- **Later:** zie _Korte paren staan ook op een telefoon naast elkaar_ in `designsysteem/` (30 november 2026).
  De twee getallen staan nu naast elkaar.
- **Later:** zie _Cijfers is zes themapagina's in de balk van Wedstrijden_ (#1812): de kaart staat op de themapagina Doelpunten, op het zachte vlak, zonder groep.
- **Later:** 19 december 2026: de kaart toont nu ook de gemiste strafschoppen (#2190), in plaats van wat onder **Gemist en gestopt** staat.
  Onder de benutte getallen staan "Voor ons, gemist" en "Tegen ons, gemist", alleen als er in het bereik minstens een gemiste strafschop is, en zonder percentage.
  Een gestopte en een gemiste strafschop tellen allebei als gemist.
  Een wedstrijd met een verslag telt die van het verslag (`match_incidents`), een wedstrijd zonder verslag die van Wikipedia (`match_penalty_misses`).
  Een verslag is er als er een opstelling is (`match_appearances`), ook met de status `bezig`, anders dan bij de kaart Formaties.
  Zo doet de import het ook, die bij zo'n wedstrijd de rijen van Wikipedia weghaalt, en telt de kaart geen strafschop twee keer.
  De regel onder de kaart zegt: "Een gemiste strafschop kennen we alleen als Wikipedia of een verslag hem noemt. Er zijn er in werkelijkheid meer."
  - **Vorm:** een wedstrijd van `listSeasonMatches` en `listAllMatches` draagt `missedPenalties`, een lijst met per strafschop alleen de kant (`ours`), zoals de doelpunten een lijst zijn.
    De kaart telt ze met dezelfde keuze van competitie als de rest, en de namen, de minuten en de redenen blijven in de database.
    Het veld is optioneel in het type, omdat de andere lijsten van wedstrijden (van een club, van Zoeken) het niet vullen.
- **Later:** 19 december 2026: een verslag zonder spelers van de tegenstander telt niet voor de tegenstander (#2209).
  De kaart telt dan diens rijen uit `match_penalty_misses`, en die van ons uit het verslag.
  Heeft het verslag wel spelers van de tegenstander, dan telt alleen het verslag.
