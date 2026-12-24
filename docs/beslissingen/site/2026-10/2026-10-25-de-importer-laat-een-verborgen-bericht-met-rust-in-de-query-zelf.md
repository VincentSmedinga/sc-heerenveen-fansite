# De importer laat een verborgen bericht met rust, in de query zelf

- **Datum:** 25 oktober 2026
- **Besluit:** het `INSERT … ON DUPLICATE KEY UPDATE` van `storeItems` zet elke kolom op de nieuwe waarde alleen als `hidden_at` leeg is (`unlessHidden`).
  Een verborgen bericht verandert dus niet: niet de kop, de link, de tijd of de betaalmuur, en ook `last_seen_at` niet.
  Het telt als ongewijzigd in het verslag.
- **Waarom:** de moderator verborg het om een reden, bijvoorbeeld een fout in de kop of een verzoek van de bron, en de bron biedt het bericht bij elke run opnieuw aan.
  Een controle op de rij die de importer eerst las, mist een bericht dat een moderator tijdens de run verbergt; de voorwaarde in de query zelf mist dat niet.
- **Alternatieven:** een bericht met `hidden_at` vooraf uit de lijst halen (snel, maar met die kleine kans op een bericht dat net verborgen is); een tabel met verborgen sleutels (een tweede plek om bij te houden).
- **Later:** een verborgen bericht blijft zoals het is.
  De importer verbergt nu ook wat later bij een verborgen verhaal komt, met een tabel van verborgen verhalen; zie _Een verborgen verhaal blijft verborgen, ook voor versies die later komen_ in `importer/` (16 december 2026).
