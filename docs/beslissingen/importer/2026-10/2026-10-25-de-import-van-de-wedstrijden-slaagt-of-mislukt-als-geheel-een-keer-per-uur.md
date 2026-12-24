# De import van de wedstrijden slaagt of mislukt als geheel, één keer per uur

- **Datum:** 25 oktober 2026
- **Besluit:** de import leest de drie pagina's van het seizoen, controleert alles en schrijft dan de wedstrijden, de stand en de gelezen pagina's in één transactie.
  Is een pagina niet te lezen, of faalt een controle, dan verandert er niets.
  Ook een ontbrekende pagina van de beker houdt de hele import tegen.
  Een bekerpagina die er wel is maar nog geen wedstrijdsjabloon heeft, zoals vroeg in een seizoen, telt als "nog geen bekerwedstrijd".
  Heeft de import eerder bekerwedstrijden van die pagina gelezen, dan is zo'n pagina veranderd en houdt ze de import tegen.
  Een wedstrijd van sc Heerenveen die de import niet kent of niet kan lezen (een datum, een tijd of een score), is dezelfde fout.
  De import van de wedstrijden en de import van de feeds lopen in dezelfde run, maar een fout in de ene stopt de andere niet.
  Een mislukte import van de wedstrijden is een waarschuwing en geen fout van de run: de exitcode blijft 0.
- **Hoe vaak:** hoogstens één keer per uur, bijgehouden in `match_imports.retry_at` (59 minuten na elke poging, bij een verzoek om te wachten zo lang als Wikipedia vraagt).
  Een run die het uur nog niet vol vindt, schrijft niets.
- **Waarom:** een stand zonder de bijbehorende uitslag, of een programma zonder de beker, zou een bezoeker iets verkeerds laten zien.
  Een verkeerde wedstrijd die een uur te lang blijft staan, kost minder dan een half bijgewerkte pagina.
  Elk uur is vaak genoeg: Wikipedia is binnen een kwartier na het fluitsignaal bijgewerkt, en een bezoeker merkt een uur verschil nauwelijks.
  Een exitcode van 1 elk uur dat Wikipedia hapert, zou de cronmail vullen.
  De gezondheid in `pnpm run import:status` houdt de mislukte runs bij en geeft exitcode 1 bij drie op rij, zoals bij de feeds.
- **Alternatieven:** per pagina schrijven (de stand en de uitslagen kunnen dan elkaar tegenspreken).
  Elke 15 minuten lezen (vier keer zoveel verzoeken aan Wikipedia voor weinig winst).
  Een ontbrekende bekerpagina overslaan (een hernoemde pagina laat dan stil onze bekerwedstrijden verdwijnen).
  Een bekerpagina zonder sjablonen altijd tegenhouden (vroeg in het seizoen blokkeert dat de competitie wekenlang).
- **Later:** zie _De play-offs voor de Conference League zijn een derde competitie, een ontbrekende pagina is geen mislukking_.
  De import leest daarna vier pagina's; alleen de pagina van de play-offs mag ontbreken (404).
- **Later:** zie _Een wedstrijd zonder score die de reader niet kan lezen, laat de import weg_ (6 december 2026).
  Alleen een gespeelde wedstrijd die de reader niet kan lezen, houdt het seizoen nog tegen.
  Een wedstrijd zonder score laat de import weg, met een waarschuwing, en de rest wordt bewaard.
