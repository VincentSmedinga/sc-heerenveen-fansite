# De kop van een kaart met een knop voor een afbeelding houdt alleen ruimte naast de knop

- **Datum:** 8 december 2026
- **Besluit:** in een venster smaller dan 20em, een telefoon met grotere tekst, houdt de kop van een kaart met de knop voor een afbeelding alleen ruimte vrij op de regels naast de knop (#2016).
  Een lege float zo hoog als het deel van de knop naast de kop neemt die ruimte in, en de regels eronder hebben de hele breedte.
  Bij 20em en breder houdt elke regel van de kop die ruimte, zoals eerst.
- **Waarom:** bij 200% op 320 pixels was de kop "Zegereeksen" maar 109 pixels breed, op elke regel.
  De laatste letter en het pictogram van het anker passen dan niet achter de laatste lettergreep, en de N stond los op een regel.
- **Alternatieven:** de knop onder de kop zetten (de kaart wordt dan hoger, ook waar de kop kort is); de kop kleiner maken; het pictogram van het anker aan meer letters vastmaken.
- **Later:** sinds 26 december 2026 staat de kop onder de knop bij een venster smaller dan 12em, zoals een telefoon met tekst op 200% (#2667).
  Daar is een woord als "Uitslagen" zo breed als de kaart, en naast de knop brak het midden in het woord.
