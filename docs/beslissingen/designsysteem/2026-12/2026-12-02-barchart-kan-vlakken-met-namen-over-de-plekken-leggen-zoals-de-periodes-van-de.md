# `BarChart` kan vlakken met namen over de plekken leggen, zoals de periodes van de hoofdtrainers

- **Datum:** 2 december 2026
- **Besluit:** `BarChart` krijgt `slices`: stukken van de plot met een eigen tint en een naam (#1872).
  Het onderdeel weet niets van trainers; de pagina geeft de vlakken, de namen en de rij van elke naam.
  - **De vorm:** een vlak heeft `from` en `to` in plekken vanaf de beginzijde met decimalen (1,25 is een kwart in de tweede plek), een `name`, `apart` voor een vlak dat anders is dan de rest (een interim-trainer) en `places`: waar de naam staat op elke breedtestap, als `{ row, end? }` of `null` voor een naam die wegblijft.
    Een vlak dat buiten de grafiek valt of geen lengte heeft, wordt niet getekend; een vlak dat erover steekt, houdt op bij de rand.
    Zonder vlakken is de uitvoer gelijk aan die van voorheen.
  - **De ligging:** de vlakken staan in de plot, van de grond tot boven de naamzone, en onder alles wat erin staat.
    De lijn van `BarChart.Trend` loopt eroverheen, en een stuk ervan onder de grond blijft buiten de vlakken.
    `dividers` blijft zoals het was.
  - **De tinten:** om en om twee lichte blauwtinten, een vlak `apart` is zand en telt niet mee in het om en om.
    Het zijn drie tokens: `--hf-colour-background-chart-slice`, `-alternate` en `-apart` (licht: blauw 50, blauw 100 en zand 100; donker: blauw 800, een stap richting blauw 600 en zand 700).
    Het ontwerp heeft in donker `#0a3a7e` voor de tweede tint; de menging is `#093b7c`, omdat het kleurenstelsel geen stap op die plek heeft en een nieuwe stap voor één tint te veel is.
    De namen in de koppenkleur halen 8,49:1 of meer op alle drie, en de haarlijn 3,45:1 of meer, in licht en donker.
  - **De haarlijnen:** 1 pixel in de grafische lijnkleur van de kaart (staalblauw), bij elke wisseling van de bovenkant van de naamzone tot de grond, behalve aan het begin van de plot.
    Een vlak van een paar dagen wordt niet breder gemaakt dan het is: op een telefoon is het ongeveer 1 pixel en de haarlijnen laten het zien.
    Geen stippellijnen.
  - **De naamzone:** boven de plot, onderdeel van de grafiek, met de rijen van de breedtestap en 0,875rem ruimte tussen de laatste rij en de plot.
    Een naam begint 3 pixels na het begin van zijn vlak, is niet vet, heeft de koppenkleur en cursief als het vlak `apart` is.
    Een naam heeft een rand in de kleur van de kaart, zodat een haarlijn er niet doorheen loopt.
    Die rand is een `text-shadow` rondom en geen `-webkit-text-stroke`, omdat axe een lijn om de tekst als de kleur van de tekst leest en dan 1,13:1 meldt.
    Een naam met `end` eindigt aan de rechterrand van de plot in plaats van aan zijn vlak te beginnen.
  - **De breedtestappen** (`barChartSliceSteps`, een container query op de grafiek zelf): smal, onder 32rem: vijf rijen en namen van 10,5 pixels, zoals een telefoon van 320 pixels (grafiek van 254 pixels).
    Middel, vanaf 32rem: vijf rijen en namen van 12 pixels, zoals een tablet.
    Breed, vanaf 56rem: vier rijen en namen van 12 pixels, zoals een kaart over een bureaublad.
    De rijen zijn 1rem hoog, en 0,90625rem op de smalle stap; de naamzone is 5 × 0,90625 + 0,875 = 5,41rem, 5 × 1 + 0,875 = 5,875rem en 4 × 1 + 0,875 = 4,875rem.
  - **Het onderdeel meet niets:** de pagina rekent de rijen uit met de echte letterbreedtes, voor de kleinste breedte van elke stap.
    Een naam die in een rij past op de kleinste breedte van zijn stap, past op elke grotere breedte, omdat een naam even breed blijft en de vlakken alleen groeien.
  - **Beeld:** de vlakken en de namen zijn verborgen voor een schermlezer en nemen geen focus.
    De pagina geeft de periodes als tekst.
- **Waarom:** de vlakken hebben de plekken en de schaal van de grafiek nodig, en `BarChart` heeft al lijnen tussen plekken (`dividers`).
  Een band eronder hangt los van de lijn en heeft op een telefoon geen plek voor de namen.
  De gegevens veranderen niet per bezoeker, dus de pagina kan de rijen op de server vastleggen met de echte lettermaten.
  Meten in de browser flikkert en werkt niet zonder JavaScript.
  Twee breedtestappen waren in het ontwerp getekend (telefoon en breed).
  Er is een derde bij gekomen, omdat de rijen voor een stap kloppen op zijn kleinste breedte: met één brede stap vanaf 32rem zou een kaart over een bureaublad moeten rekenen alsof hij 32rem breed was, en de meeste namen vallen dan weg.
- **Alternatieven:** een omhullend onderdeel dat de plekken opnieuw uitrekent; een aparte band onder de grafiek, met of zonder lijst eronder; stippellijnen in plaats van haarlijnen en tinten; de browser de namen laten meten; twee stappen met één grens, op 40rem.
- **Nadeel:** de pagina moet de rijen per stap uitrekenen en meegeven, drie sets in plaats van één.
  Een naam die in geen enkele stap een rij heeft, staat er niet, en de pagina moet dan de tekst erbij geven.
- **Buiten dit besluit:** een tooltip met de trainer van een seizoen, en het uitrekenen van de vlakken uit de periodes (#1825).
- **Later:** sinds 13 december 2026 zijn er zeven breedtestappen in plaats van drie (#2029); zie _De namen van de vlakken in `BarChart` hebben zeven breedtestappen_.
  De vormen `from`, `to`, `apart`, `places` en de tinten blijven.
