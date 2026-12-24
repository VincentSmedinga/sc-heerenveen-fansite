# De pagina toont het geboortejaar en de geboorteplaats, niet de geboortedatum

- **Datum:** 11 november 2026
- **Besluit:** onder de naam staat "geboren in 1974 in Emmen" (#1079).
  De volledige geboortedatum uit `persons.birth_date` blijft in de database en staat niet op de site, ook niet in de broncode of de metadata.
  Zonder jaar of plaats valt dat deel weg.
- **Waarom:** de geboortedatum van een levende speler is een persoonsgegeven (zie het commentaar bij `persons` in het schema).
  Het jaar is genoeg voor een supporter, en de volledige datum staat een klik verder op Wikipedia.
- **Alternatieven:** de volledige datum en plaats; geen van beide.
