# Herkomst door de jaren en Leeftijd van de selectie tellen de selectie zoals Spelers die toont

- **Datum:** 5 december 2026
- **Besluit:** Herkomst door de jaren en Leeftijd van de selectie op Spelers · Historie tellen dezelfde spelers als de kaart Selectie en het feit in Meer van (#1954).
  Dat is iedereen van de selectie zonder de spelers die we alleen uit een verslag kennen, behalve als de verslagen de beste bron zijn of als de redactie de selectie compleet heeft gemaakt.
  De database geeft daarvoor de bron per speler en per seizoen mee, zonder migratie.
  - **Eén regel:** `shownPlayers` in `src/season-squad.ts` is de regel voor de kaart Selectie (`cardPlayers`), het feit in Meer van en de twee kaarten, via `squadPersonsOf`.
  - **De gegevens:** `listPersonSeasons` geeft per persoon en seizoen ook de bron van de rij, en `listSquadCompleteness` (eerst `listSquadLevels`) geeft per seizoen ook de beste bron en de markering van de redactie.
  - **Wat hetzelfde blijft:** de jaren bij de club op Doelpunten en Meeste seizoenen in de selectie tellen elk seizoen met een rij, ook uit een verslag (`getPersonSeasons`).
    De kerngetallen van Historie ook.
    De gearceerde staven en de stippellijn volgen het niveau van de selectie, zoals eerst.
  - **Een seizoen zonder spelers:** laat de regel van een seizoen niemand over, dan staat het niet op de kaarten.
    In de kopie van acceptatie van 25 november 2026 komt dat niet voor.
  - **Drie uitzonderingen:** Meer van telt rijen, en de twee kaarten tellen personen.
    Een rij zonder persoon telt dus alleen in Meer van, en een persoon met twee rijen in één seizoen telt daar twee keer.
    Heeft een persoon geen land en zijn rij wel, dan neemt Meer van het land van de rij en de kaarten niet.
    In de kopie van acceptatie van 25 november 2026 komt geen van de drie voor.
  - **Wat bezoekers zien:** in die kopie tellen 1992/93, 1997/98, 2006/07 en 2026/27 een tot zeven spelers minder.
- **Waarom:** twee kaarten over hetzelfde seizoen moeten hetzelfde getal geven, en de lijst van de selectie op Spelers laat die spelers ook weg.
  De twee kaarten op Historie lezen dezelfde gegevens, dus ze veranderen samen.
- **Alternatieven:** alle kaarten alle spelers van de selectie laten tellen, ook die uit alleen een verslag; alleen Herkomst door de jaren aanpassen.
- **Later:** zie _Historie onder Spelers heet Selecties_ (26 december 2026): de twee kaarten staan op Selecties.
- **Later:** zie _Selecties zet Nederlandse en buitenlandse spelers niet tegenover elkaar_ in `redactie/`.
- **Later:** de uitzondering voor de spelers uit de wedstrijdgegevens vervalt; zie _De kaart Selectie toont iedereen die dat seizoen speelde_ (1 januari 2027).
  `shownPlayers` en `cardPlayers` bestaan niet meer.
