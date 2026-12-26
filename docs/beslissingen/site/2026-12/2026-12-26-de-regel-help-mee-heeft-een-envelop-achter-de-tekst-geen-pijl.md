# De regel Help mee heeft een envelop achter de tekst, geen pijl

- **Datum:** 26 december 2026
- **Besluit:** de regel "Weet je meer? Help mee" (`Page.Invitation`) heeft een envelop achter het laatste woord, op de plaats van de pijl.
- **Waarom:** je komt bij een formulier, en dat zie je zo vooraf.
- **Hoe:** `Page` zet de envelop zelf met `attachIcon`.
  `Link` blijft zijn envelop vóór een e-mailadres zetten; er is geen nieuwe prop.
- **Alternatieven:** de pijl houden, zoals bij elke andere link naar een pagina.
  De plaats van de envelop in `Link` laten afhangen van `mailto:`; dat maakt de plaats van een pictogram onzichtbaar afhankelijk van het adres.
