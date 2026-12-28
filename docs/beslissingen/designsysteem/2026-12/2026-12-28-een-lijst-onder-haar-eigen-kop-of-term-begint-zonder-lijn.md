# Een lijst onder haar eigen kop of term begint zonder lijn

- **Datum:** 28 december 2026
- **Besluit:** de eerste rij van een lijst met lijnen heeft geen lijn en geen ruimte erboven als de lijst bij wat erboven staat hoort (#2799).
  Dat is zo direct onder een kop (ook de kop van een eerste onderdeel en een kop met de knop voor een afbeelding), onder de term van een `DescriptionList`, onder de knop van een `Disclosure` en bovenaan een kaart, ook als een `ShowAll` de lijst vasthoudt.
  Onder de knop van een `Disclosure` blijft boven de lijst wel een kleine ruimte, zodat een link in de eerste rij niet tegen de knop aan staat.
  Tussen de rijen blijven de lijnen staan.
  Een lijst met kolommen of met delen naast elkaar houdt haar lijnen.
  De regel staat in `row-lines.css`, en niet bij de pagina's.
- **Waarom:** de kop scheidt de lijst al van wat erboven staat, dus de lijn eronder voegt niets toe.
  Met kolommen of delen naast elkaar staat de lijn bij elke kolom, en zonder de eerste lijn ziet de ene kolom er anders uit dan de andere.
- **Alternatieven:** per pagina een klasse om de lijn weg te halen (dan moet elke nieuwe lijst eraan denken); de ruimte boven de eerste rij houden (dan staat de lijst verder van haar kop dan ander werk in een kaart); ook lijsten met kolommen zonder eerste lijn (dan staan de kolommen ongelijk).
