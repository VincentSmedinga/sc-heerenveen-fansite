# De plek per speelronde staat op Wedstrijden, onder de stand

- **Datum:** 9 november 2026
- **Besluit:** de kaart "Onze plek per speelronde" staat in de zijkolom van Wedstrijden, direct onder Stand of Eindstand, op de plek waar "Onze plek door de jaren" stond (#411).
  Hij heeft het anker `#onze-plek-per-speelronde`, een link in "Op deze pagina:", de regel "Alleen de Eredivisie" en de bronvermelding onderaan de zijkolom.
  - **De lijn:** `BarChart.Trend` met een omgekeerde schaal (plek 1 bovenaan, 1 tot 18) en de speelrondes 1 tot 34 onderaan.
    De lijn is voor een schermlezer verborgen.
  - **De gegevens:** `placePerRoundOf` rekent de stand na elke ronde uit `league_results`, dus er is niets nieuws bewaard.
    De volgorde is punten, doelsaldo, gescoorde doelpunten, en dan de naam van A tot Z voor clubs die dan nog gelijk staan (zoals `lastFiveStandings`); de echte regels voor een onderling duel kennen we niet uit de uitslagen.
    Een ronde telt als er negen uitslagen van 18 verschillende clubs zijn, en een ronde is een punt als ook alle rondes ervoor tellen.
    Een uitgestelde wedstrijd houdt zijn eigen ronde en is er pas als hij gespeeld is, dus tot dan is zijn ronde en elke ronde erna een open plek in de lijn.
    Het lopende seizoen toont de lijn tot de laatste complete ronde.
  - **Onder de lijn:** een gesloten `Disclosure` met één zin met de hoogste en de laagste plek van het seizoen, met de ronde erbij (de eerste ronde waarin we die plek hadden), en een `DataTable` met Ronde, Plek en Punten, de nieuwste bovenaan.
    Een open ronde tussen twee rondes met een punt is een rij met streepjes en de notitie "nog niet alle wedstrijden gespeeld".
    Elk punt heeft een label zoals "Ronde 12: plek 4, 20 punten".
- **Waarom:** de stand en onze plek erin horen bij elkaar, en de plek in de zijbalk was al van een kaart met een lijn.
  Een open plek is eerlijker dan een gok.
- **Alternatieven:** op Cijfers, naast "Onze plek in de competitie"; een nieuw onderdeel `LineChart`.
- **Later:** zie _De kaart heet "Verloop op de ranglijst" en toont de hoogste en laagste plek als lijst_ in `redactie/`: de kaart heet nu "Verloop op de ranglijst" met het anker `#verloop-op-de-ranglijst`, de zin boven de tabel is een lijst boven de uitklapper en het label van een punt noemt de punten niet meer.
- **Later:** zie _Cijfers is zes themapagina's in de balk van Wedstrijden_ (1 december 2026, #1816): de kaart staat niet meer op Wedstrijden maar op de themapagina Seizoen, in de brede kolom, wit en zonder link in een balk "Op deze pagina:".
  Wat de kaart toont en wanneer ze ontbreekt, blijft zo.
- **Later:** zie _Verloop op de ranglijst wacht niet op een uitgestelde wedstrijd_ (14 december 2026, #2119): een wedstrijd die nog niet is gespeeld, houdt de lijn niet meer tegen.
  De lijn loopt tot onze laatste ronde met een uitslag, en een ronde waarin een uitslag ontbreekt heeft een plek en een sterretje.
- **Later:** zie _Elke pagina met vijf kaarten of meer heeft de balk "Op deze pagina:"_ (23 december 2026, #2489): de themapagina Seizoen heeft de balk, met een link "Verloop" naar de kaart als die er is.
