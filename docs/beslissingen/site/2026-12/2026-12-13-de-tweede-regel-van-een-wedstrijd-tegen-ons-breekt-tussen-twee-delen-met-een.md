# De tweede regel van een wedstrijd tegen ons breekt tussen twee delen, met een inline-blok in de kaart

- **Datum:** 13 december 2026
- **Besluit:** elk deel van de tweede regel, met de punt erachter, is een `Text` met `display: inline-block` in zijn `style` (#2095).
  De regel breekt zo alleen tussen twee delen.
  Een deel breekt alleen zelf af als het breder is dan de hele regel.
  Dat gebeurt alleen met de tekst op 200 procent in een venster smaller dan 375 pixels, en dan schuift niets zijwaarts.
- **Waarom:** met een harde spatie tussen getal en woord brak de browser bij tekst op 150 procent "minuten" midden in het woord.
  De site heeft geen eigen CSS, en haar Content Security Policy staat `style` in de opmaak al toe.
- **Alternatieven:** een harde spatie tussen getal en woord (breekt midden in een woord); `white-space: nowrap`, zoals onder een doelpuntenmaker (een breed deel steekt dan uit de smalle lijst); een klasse in het designsysteem (een klasse, een verhaal en een test voor één kaart, terwijl het issue daar geen wijziging verwacht).
- **Later:** zie _Een deel van de tweede regel is een rij van zijn inhoud en de punt, voor beide lijsten_ (14 december 2026, #2096): `inline-flex` in plaats van `inline-block`.
  En zie _Een lijst met lijnen in een uitklapper heeft op een smalle telefoon met grote tekst minder ruimte aan de zijkanten_ in `designsysteem/`: de datum blijft daar nu heel.
