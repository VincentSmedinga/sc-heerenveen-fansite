# Leeftijd van de selectie toont de gemiddelde leeftijd op 1 september

- **Datum:** 2 december 2026
- **Besluit:** de kaart Leeftijd van de selectie op Historie toont per seizoen de gemiddelde leeftijd van de selectie op 1 september, zonder namen en zonder geboortedata (#1897).
  "De selectie in het kort" toont de leeftijd van nu.
  Elke kaart zegt welke ze toont: de zin boven de grafiek noemt "op 1 september", en de regel van "In het kort" heet "Gemiddelde leeftijd nu".
  - **Wie telt:** per seizoen de spelers met een rij in de selectie, één keer per persoon, ook wie al vertrok.
    Alleen een speler met een volledige geboortedatum (de precisie `day`) telt mee.
    Zijn leeftijd is het aantal dagen van de geboorte tot 1 september van het eerste jaar van het seizoen, gedeeld door 365,2425.
    Een seizoen zonder bekende geboortedatum heeft geen punt.
    Het gemiddelde is afgerond op één decimaal voordat de grafiek, de tooltip en de tabel het krijgen.
    Een leeftijd tot op de dag zou van een seizoen met één bekende geboortedatum die datum prijsgeven.
  - **Wat we missen:** de regel over de gegevens zegt van hoeveel spelers we de volledige geboortedatum niet kennen, in de kopie van acceptatie van 25 november 2026: "Van 13 van de 471 spelers kennen we de volledige geboortedatum niet."
    Per seizoen staat het in de tabel, in de kolom "Met geboortedatum" naast "Spelers".
    Zo volgt de kaart het hoofdstuk Redactie: wat we niet weten staat in die ene regel aan het eind, niet onder de grafiek.
  - **Gestippeld:** een seizoen waarvan de selectie waarschijnlijk niet compleet is (`deels`, `weinig` of `onbekend` in `squad_completeness`, dezelfde grens als Herkomst door de jaren), is een gestippeld stuk lijn (`apart` van `BarChart.Trend`).
    De legenda onder de grafiek telt ze, en in de tabel heeft zo'n seizoen een voetnoot.
  - **De zin boven de grafiek** noemt het eerste seizoen en het seizoen met de laagste leeftijd van de seizoenen waarvan de selectie waarschijnlijk wel compleet is.
    Is dat seizoen niet jonger dan het eerste, op één decimaal, dan noemt de zin alleen het eerste.
  - **De schaal** begint bij 0, zoals elke `BarChart`, met lijnen op 10, 20 en 30 jaar.
    De lijn beweegt dan minder dan op een afgekapte schaal, maar blijft eerlijk, en de getallen staan als tekst.
- **Waarom:** _De kaart "De selectie in het kort" toont de leeftijd van nu, alleen in het lopende seizoen_ (14 november 2026) wees de leeftijd op de eerste dag van het seizoen af voor die kaart.
  Een grafiek over alle seizoenen heeft een vast peilmoment nodig, en de leeftijd van nu bestaat niet voor een afgelopen seizoen.
  Het verschil tussen de twee getallen komt door de datum en door de spelers die al vertrokken: in de kopie van acceptatie van 25 november 2026 was 2026/27 23,6 jaar op 1 september.
- **Alternatieven:** de leeftijd op de eerste wedstrijd van het seizoen; de leeftijd van nu, alleen voor het lopende seizoen; per seizoen een zin onder de grafiek over de spelers zonder geboortedatum (dat waren er twaalf in de kopie, te veel zinnen voor één kaart).
- **Later:** zie _Herkomst door de jaren en Leeftijd van de selectie tellen de selectie zoals Spelers die toont_ (5 december 2026).
  Een speler die we alleen uit een verslag kennen, telt niet meer mee als een betere bron het seizoen heeft, tenzij de redactie de selectie compleet heeft gemaakt.
  De rest blijft gelden.
- **Later:** zie _Leeftijd van de selectie toont een leeftijd pas vanaf drie bekende geboortedata_ (5 december 2026).
  Afronden op één decimaal is niet genoeg: een seizoen met minder dan drie bekende geboortedata heeft geen punt en geen leeftijd.
  De rest blijft gelden.
- **Later:** zie _De as van de leeftijd begint vlak onder het laagste gemiddelde_ (23 december 2026).
- **Later:** zie _De tabel van Leeftijd van de selectie heeft geen kolom "Met geboortedatum"_ (23 december 2026).
- **Later:** zie _Historie onder Spelers heet Selecties_ (26 december 2026): de kaart staat op Selecties.
- **Later:** zie _Selecties zet Nederlandse en buitenlandse spelers niet tegenover elkaar_ in `redactie/`.
- **Later:** een speler uit de wedstrijdgegevens telt nu altijd mee; zie _De kaart Selectie toont iedereen die dat seizoen speelde_ (1 januari 2027) in `site/`.
