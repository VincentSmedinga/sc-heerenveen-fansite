# De controle op de grootte van doelen draait apart, bovenaan de pagina

- **Datum:** 30 december 2026
- **Besluit:** `checkPage` draait axe twee keer: eerst elke regel behalve `target-size`, daarna alleen `target-size`, nadat de pagina naar boven is gescrold.
  Elke regel blijft aan.
  Wat bovenaan verborgen is, zoals de link "Naar boven", meet deze run niet.
  De test van die link meet haar grootte zelf, terwijl ze in beeld is.
  Akkoord van de projecteigenaar.
- **Waarom:** de bovenste rij van de header blijft bij het scrollen staan.
  axe meet soms terwijl de pagina nog vloeiend scrolt, bijvoorbeeld naar de foutmeldingen van een formulier, of nadat de regel voor contrast zelf heeft gescrold.
  Een doel dat dan half onder de rij ligt, telt als te klein.
  In CI faalden zo een keuzerondje van de fantest en de links in de werkbalk van het beheer.
  De focus van het toetsenbord komt wel vrij onder de rij, door `scroll-padding`.
- **Nadeel:** elke controle van een pagina draait axe twee keer en duurt iets langer.
  Een doel dat alleen op een gescrolde pagina te klein is, ziet deze regel niet.
- **Alternatieven:**
  - De rij niet laten staan: dan vervalt wat bezoekers met deze wijziging krijgen.
  - Alleen naar boven scrollen vóór één run van axe: de regel voor contrast scrolt daarna weer, en de tests faalden nog.
  - `target-size` uitzetten of elementen uitsluiten: dan toetsen we minder.
