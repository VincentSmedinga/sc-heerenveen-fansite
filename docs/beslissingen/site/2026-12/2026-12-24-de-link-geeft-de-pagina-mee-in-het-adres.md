# De link geeft de pagina mee in het adres

- **Datum:** 24 december 2026
- **Besluit:** De link heeft het pad van de pagina in `?pagina=`.
  Alleen het pad van een bestaande openbare pagina telt.
- **Waarom:** dat werkt zonder JavaScript, blijft kloppen bij doorklikken en bij herladen.
- **Alternatieven:** de `Referer` van het verzoek, die een browser kan weglaten en die niet klopt na herladen.
