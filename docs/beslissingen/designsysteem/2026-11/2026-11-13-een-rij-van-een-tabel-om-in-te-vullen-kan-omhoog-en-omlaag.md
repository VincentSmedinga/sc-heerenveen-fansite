# Een rij van een tabel om in te vullen kan omhoog en omlaag

- **Datum:** 13 november 2026
- **Besluit:** een rij van `InputTable` kan twee knoppen krijgen naast de prullenbak, met een pijl omhoog en een pijl omlaag (`move` in de rij, `moveLabels` in de tabel).
  Het zijn verzendknoppen, zoals de prullenbak, dus het werkt ook zonder JavaScript.
  Waar een rij niet verder kan, is de knop er niet: de eerste rij heeft geen knop omhoog en de laatste geen knop omlaag.
  Elke knop heeft een `id`, zodat de server kan zeggen welke knop na de verplaatsing de focus krijgt.
  Een schermlezer hoort de naam van de rij en dan "omhoog" of "omlaag", zoals bij de prullenbak.
  `IconButton` kent daarvoor de pictogrammen `arrow-up` en `arrow-down`.
- **Waarom:** bij een lijst waarin de volgorde telt, zoals de spelers van een opstelling, moet de redacteur een rij kunnen verplaatsen zonder haar weg te halen en opnieuw in te vullen.
  Een knop die niets doet, is een stop voor het toetsenbord en een zin voor een schermlezer die nergens op slaat.
- **Alternatieven:** slepen (geen toetsenbord, veel code); een veld "plaats" (de redacteur moet tellen); de knop uitschakelen bij de eerste en de laatste rij (de Tab-volgorde stopt dan op een dode knop).
- **Later:** zie _Een rij van een tabel om in te vullen kan op één regel staan_ (19 december 2026): op één regel en in het blok van die vorm blijft de plek van een knop die er niet is leeg.
