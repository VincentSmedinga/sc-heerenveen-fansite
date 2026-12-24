# De vlag is een intern onderdeel, en een stadion of een club is geen achternaam

- **Datum:** 23 november 2026
- **Besluit:** de vlag en het kader met de code zijn een intern onderdeel `Flag` (`hf-flag`, `hf-flag-code`), dat niet uit het pakket wordt geëxporteerd (#1607).
  `PlayerName` en `CountryName` gebruiken het allebei en blijven twee onderdelen.
  `ShortStaff` krijgt de prop `name` voor een naam in één stuk, zoals een stadion of een club, naast `givenName` en `surname` voor een persoon; de types laten niet allebei toe.
  De klassen `hf-short-line-opponent` en `hf-short-line-where` heten nu `hf-short-line-main` en `hf-short-line-aside`.
- **Waarom:** een stadion is geen achternaam, en `CountryName` leende de klassen van `PlayerName`.
  De twee onderdelen blijven op grond van het besluit van 11 november 2026.
  De oude klassenamen zeiden dat een regel over een tegenstander ging, terwijl `ShortFact` en `ShortStaff` ze voor elke regel gebruiken.
- **Alternatieven:** een apart onderdeel voor plekken (meer code voor dezelfde regel); `CountryName` en `PlayerName` samenvoegen (draait het besluit van 11 november terug).
