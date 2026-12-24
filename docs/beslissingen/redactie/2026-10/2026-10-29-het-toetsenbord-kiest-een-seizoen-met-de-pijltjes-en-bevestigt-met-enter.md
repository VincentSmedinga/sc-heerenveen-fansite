# Het toetsenbord kiest een seizoen met de pijltjes en bevestigt met Enter

- **Datum:** 29 oktober 2026
- **Besluit:** de `SeasonPicker` verstuurt het formulier zodra een seizoen is gekozen met de muis, een vinger of de open lijst, en wacht bij een keuze met een toets (de pijltjes, Home, End, Page up, Page down, een letter of cijfer) op Enter.
  Een keuze die niet is bevestigd, gaat terug naar het seizoen van de pagina zodra de lijst de focus verliest.
  Een regel zegt het vooraf, en de lijst noemt haar met `aria-describedby`.
  Er staat "De pagina wisselt direct van seizoen." en "Kies met de pijltjes en bevestig met Enter."
  Met JavaScript zijn die regel en het label "Seizoen" niet te zien (`hf-visually-hidden`), maar een schermlezer leest ze voor; de projecteigenaar wilde geen tekst om de lijst (29 oktober 2026).
  Zonder JavaScript staan het label en de knop "Toon" er wel, en de regel niet, want die knop is dan het antwoord.
- **Waarom:** een gesloten keuzelijst stuurt in sommige browsers `change` bij elke pijltoets.
  Dan verspringt de pagina bij de eerste pijl en komt een bezoeker met het toetsenbord nooit bij een seizoen verder weg.
  Op een Mac, bekeken in Chromium en WebKit, openen de pijltjes de lijst, en een letter of cijfer verandert de keuze zonder te versturen; Enter verstuurt dan.
  In de open lijst bevestigt Enter de keuze, dus daar werkt het zonder iets extra's.
- **Nadeel:** een bezoeker die met een toets kiest, moet Enter drukken, en een ziende bezoeker leest dat niet vooraf.
  De lijst naast de kop "Wedstrijden 2025/26" zegt zelf wat ze is, en Enter is wat een formulier altijd doet.
- **Alternatieven:** versturen bij het verlaten van het veld (de bezoeker verlaat het veld met Tab en de pagina verspringt, zonder dat hij dat vroeg).
  Alleen een knop "Toon" houden, ook met JavaScript (de projecteigenaar wil dat een keuze direct verstuurt).
  Een keuze met een pijl na een korte pauze versturen (een bezoeker met een motorische beperking haalt de pauze niet).
