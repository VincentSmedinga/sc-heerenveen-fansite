# De accountknop toont een ring met een hoofd en schouders

- **Datum:** 27 november 2026
- **Besluit:** de accountknop (`AccountButton`) toont een ring met een hoofd en schouders; ingelogd is het een gevulde schijf met uitgesneden initialen (#1710).
  - Het pictogram staat op het raster van 16 bij 16, met een lijn van 1,5, op de 26 pixels van `RoundButton`.
  - Uitgelogd is de romp een schijf, even groot als de ring, die ver eronder staat.
    De ring snijdt hem af, zodat alleen de schouders te zien zijn.
  - Ingelogd staat de romp in het midden en bedekt hij het hoofd.
    De initialen zijn eruit gesneden met een masker, op 0,7 van de maat in `glyphs.ts`.
    Een naam zonder letter die we kunnen tekenen, geeft de dichte schijf.
- **Waarom:** het pictogram past in maat en lijn bij de zon en de maan ernaast.
- **Alternatieven:** de supporter met de sjaal houden; vijf andere nieuwe tekeningen.
- **Later:** zie _Een achtste reeks kleine vondsten_ (#2298, 21 december 2026): de initialen staan op schaal 0,85 (3,4 bij 4,25) in plaats van 0,7, beginnen 5,875 van boven, zodat hun midden op het midden van de ring ligt, en staan 1 uit elkaar.
  Waarom: de letters waren aan de kleine kant; met 1 tussen de vakken blijft de buitenste hoek binnen de ring.
