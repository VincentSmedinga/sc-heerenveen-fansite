# Een lijst met lijnen in een uitklapper heeft op een smalle telefoon met grote tekst minder ruimte aan de zijkanten

- **Datum:** 14 december 2026
- **Besluit:** staat er een `List` met `lines` in een `Disclosure`, dan is de ruimte links en rechts in een venster smaller dan 20em kleiner (#2096).
  De grens is die van een telefoon met grotere tekst; bij gewone tekst verandert er niets.
  De uitklapper zonder rand (`plain`) had die ruimte al niet.
- **Waarom:** op 320 pixels met tekst op 200 procent was zo'n regel 124 pixels breed, en een datum met haar punt tot 177 pixels.
  De datum brak dan middenin.
  Met minder ruimte is de regel 180 pixels.
  Dit geldt ook voor "Tegen ons" op een spelerspagina.
- **Alternatieven:** de datum laten breken; de rand van de uitklapper weghalen (dan ziet hij er ook bij gewone tekst anders uit); minder ruimte in elke uitklapper; minder ruimte in de kaart.
- **Later:** de kaart Tegen ons heeft sinds 14 december 2026 geen uitklapper meer (#2099); de regel geldt voor de andere uitklappers met zo'n lijst.
