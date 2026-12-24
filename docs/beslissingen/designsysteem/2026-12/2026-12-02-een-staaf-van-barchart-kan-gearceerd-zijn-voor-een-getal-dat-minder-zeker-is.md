# Een staaf van `BarChart` kan gearceerd zijn, voor een getal dat minder zeker is

- **Datum:** 2 december 2026
- **Besluit:** `BarChartBar` heeft `hatched` (#1895).
  Een gearceerde staaf heeft schuine strepen in de kleur van de staaf, met het vlak van de kaart ertussen, in plaats van een effen vlak.
  - **Het uiterlijk:** de staaf heeft dezelfde hoogte, breedte en kleur als een gewone en een hele rand van 1px in die kleur.
    De strepen lopen onder 45 graden, zijn 2px breed en staan 2px uit elkaar, zodat een staaf van 6 pixels er nog een paar toont.
    De kleur is een deel van de kleur van de toon, op dezelfde sterkte als een gewone staaf: de strepen halen dus op de kaart dezelfde 3:1 als een gewone staaf (groen 3,39:1 in licht en 4,81:1 in donker).
    Er komt geen nieuwe kleur en geen nieuwe token.
  - **Wat het zegt:** het onderdeel weet alleen dat de staaf anders is.
    De pagina zegt in woorden naast de grafiek waarvoor het patroon staat, zoals "een seizoen waarvan de selectie waarschijnlijk niet compleet is".
    De grafiek blijft verborgen voor een schermlezer, dus de pagina geeft de getallen en die uitleg als tekst.
  - **De rest:** de tooltip, het label boven de staaf, `BarChart.Trend`, de staaf met waarde 0 en een staaf in een paar werken als bij een gewone staaf.
    Een grafiek zonder gearceerde staven geeft dezelfde uitvoer als voorheen.
  - **Geforceerde kleuren:** de strepen en de rand zijn `CanvasText` en het vlak ertussen blijft leeg.
- **Waarom:** een grafiek moet zonder kleur te lezen zijn (#1873), en bij 12 van de 37 seizoenen is de selectie waarschijnlijk niet compleet (#1896).
  Een patroon zegt "minder zeker" zonder dat de staaf van kleur verandert, en het werkt voor wie kleuren niet uit elkaar houdt.
  Het vlak tussen de strepen is doorzichtig, zodat het de kaart is waarop de grafiek staat, ook een zachte of warme.
- **Alternatieven:** een lichtere tint van de staaf (kleur alleen is geen goed teken); een gestippelde rand om een leeg vlak (de staaf lijkt dan weg te vallen op een telefoon); een eigenschap op de hele grafiek in plaats van op één staaf (een grafiek wil er een paar hebben, naast gewone staven).
- **Nadeel:** een hulplijn achter de grafiek is te zien tussen de strepen, omdat het vlak doorzichtig is.
- **Buiten dit besluit:** een patroon voor `negative` naast de kleur (#1875), een patroon voor de lijn van `BarChart.Trend` (die heeft zijn eigen gestippelde stuk), en de kaart die het gebruikt (#1896).
