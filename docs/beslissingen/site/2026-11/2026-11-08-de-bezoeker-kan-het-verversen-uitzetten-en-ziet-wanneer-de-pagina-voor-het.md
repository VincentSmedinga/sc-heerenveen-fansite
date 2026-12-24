# De bezoeker kan het verversen uitzetten en ziet wanneer de pagina voor het laatst is bijgewerkt

- **Datum:** 8 november 2026
- **Besluit:** boven de kop van een wedstrijd die live is staan "Bijgewerkt om 15:42" (Nederlandse tijd), een knop "Ververs nu" en een schakelaar "Ververs automatisch" die aan staat (`Switch` uit het designsysteem).
  Zonder JavaScript is "Ververs nu" een gewone link naar dezelfde pagina en is er geen schakelaar.
  Een bezoeker die de schakelaar uitzet, houdt hem uit tot de pagina opnieuw wordt geladen: de site bewaart geen keuzes van bezoekers.
  Mislukt een verzoek, dan blijven de pagina en de tijd van het laatste gelukte verzoek staan, en volgt de volgende poging een minuut later.
- **Waarom:** bewegende of veranderende inhoud moet te stoppen zijn (WCAG 2.2.2).
- **Alternatieven:** de keuze bewaren (de site bewaart niets van bezoekers); geen schakelaar.
- **Later:** de verversingskaart staat onder de kaart met de uitslag, niet "boven de kop".
  De schakelaar staat onder de knop, zie _De schakelaar voor het verversen staat onder de knop_ (30 november 2026).
