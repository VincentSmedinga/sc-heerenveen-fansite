# Elke lezing die een deel weglaat, meldt dat aan de aanvraag

- **Datum:** 1 januari 2027
- **Besluit:** een lezing die mislukt en waarna de pagina doorgaat, gebruikt `logFailedPart` (`src/part-failure.ts`) in plaats van `console.error`.
  Die schrijft dezelfde regel in het logboek en onthoudt voor de rest van de aanvraag, met `cache` van React, dat een deel niet lukte.
  `FailedPartNotice` onder de kop van een pagina leest dat, en toont de regel.
  - De link heeft een leeg adres (`href=""`): de browser opent dan de pagina zelf, met de keuzes in het adres.
  - Een lezing die op de foutpagina uitkomt, of die geen pagina oplevert (de sitemap, een deelafbeelding), gebruikt `console.error`.
  - De balk onder het hoofdmenu doet niet mee: zonder de gegevens gaan de tabbladen Beker en Europa naar alle seizoenen, en er ontbreekt niets.
- **Waarom:** de lezingen staan op ruim zestig plekken, diep onder de pagina's.
  Zo hoeft geen pagina het antwoord door te geven.
- **Nadeel:** de pagina moet alles gelezen hebben voordat ze wordt getekend.
  Een component die zelf pas later leest, komt te laat voor de regel.
  Nu doet geen openbare pagina dat.
- **Alternatieven:** elke pagina de mislukte lezingen zelf laten verzamelen (tientallen pagina's, en een nieuwe lezing is makkelijk te vergeten); de regel altijd in de HTML zetten en met CSS tonen (dan staat de zin op elke pagina, ook voor zoekmachines); de regel in de layout (die tekent vóór de pagina gelezen heeft, en staat niet onder de kop).
