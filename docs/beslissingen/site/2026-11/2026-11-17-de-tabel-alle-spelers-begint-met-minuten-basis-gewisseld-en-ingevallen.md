# De tabel Alle spelers begint met minuten, basis, gewisseld en ingevallen

- **Datum:** 17 november 2026
- **Besluit:** de tabel Alle spelers heeft de kolommen minuten, basis, gewisseld, ingevallen, doelpunten, assists, geel en rood, in die volgorde (#1370).
  De kolom gespeeld is weg en gewisseld is nieuw.
  De kolommen staan verder uit elkaar dan eerst, met ongeveer 10 pixels ruimte links van elke cel: meer past niet op een telefoon van 320 pixels breed zonder zijwaarts te scrollen.
- **Waarom:** gespeeld is basis plus ingevallen, en de kolom kost op een telefoon ruimte.
  De volgorde vertelt het verhaal van een wedstrijd: hoe lang, uit de basis, eruit, erin.
  De minuten blijven de sleutelkolom, want de lijst is erop gesorteerd.
- **Alternatieven:** gespeeld houden als eerste kolom, afgewezen omdat het negen kolommen geeft en de tabel op een telefoon breder wordt.
- **Later:** vervangt de kolommen en hun volgorde in _De kaarten Assists, Minuten en Alle spelers lezen alleen de verslagen_ (7 november 2026).

- **Datum:** 17 november 2026
- **Besluit:** gewisseld is een nieuwe kolom, geteld uit `match_substitutions` door `readPlayerReportStats` als `substitutedOff`: de keren dat een speler in een verslag dat `klaar` is uit het veld ging voor een wisselspeler.
  Een speler die in de wedstrijd van een rode kaart af ging, is niet gewisseld, en een speler die eerst inviel en dan werd gewisseld, telt in beide kolommen.
- **Waarom:** de gegevens zijn er al, en ingevallen zonder gewisseld laat de helft van de wissels weg.
- **Later:** zie _De kaarten heten Speeltijd per speler en Beslissing_.
