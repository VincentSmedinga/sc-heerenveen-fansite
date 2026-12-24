# Zuinig werken is een regel, met harde grenzen

- **Datum:** 2 november 2026
- **Besluit:** zuinig werken met tokens is een regel voor alle agents, met een eigen hoofdstuk in `AGENTS.md` (_Working efficiently_), een tabel met grenzen en een overzicht van de werkstroom.
  De grenzen: hooguit twee Builders tegelijk (een Builder telt mee terwijl hij bouwt of zijn Reviewer draait), twee reviewrondes per pull request, een nieuwe Coordinator-sessie bij ongeveer 300.000 tokens of na een reeks samenvoegingen, hooguit vier vragen per ronde bij het specificeren (de Coordinator één ronde, een Specifier twee), één bericht per gebeurtenis die om een besluit vraagt, Fable alleen waar `AGENTS.md` het noemt, en een tempo van ongeveer 14% van het weekplafond per dag (boven de 20%: één Builder en de rij wacht).
  Controles draaien op de voorgrond en één keer, zonder achtergrondmonitors, en een briefing is kort.
- **Waarom:** op 2 november 2026 waarschuwde de pagina met het gebruik dat het weekplafond donderdag op zou zijn, twee dagen voor de reset.
  Elke beurt van een sessie leest de hele context opnieuw, en elk bericht van een andere sessie start een beurt.
  Een Coordinator-sessie van zo'n 470.000 tokens, meldingen over niets ("een late regel van een monitor") en drie of vier Builders tegelijk maakten dat duur.
- **Alternatieven:** het bij richtlijnen houden zonder cijfers (een wachtrij of een vrije plek was elke keer een reden om ze te passeren).
  Een vast aantal Builders van één (te langzaam voor de week).
  Een Coordinator-sessie per dag (een natuurlijk breekpunt is beter dan een kloktijd).
- **Later:** zie _Elk nieuw issue start meteen een Specifier, die zichzelf archiveert_ (2 november 2026): de grens voor het specificeren is hooguit twee rondes, in de sessie van de Specifier.
- **Later:** zie _De Coördinator plant Builders op de belasting van de computer_ (22 november 2026): de grens van twee Builders tegelijk is vervangen door een regel op de belasting, met hoogstens vier.
- **Herzien:** als de grenzen te strak blijken voor de snelheid die we willen, of als het plafond niet meer knelt.
- **Later:** zie _De regels van het project blijven openbaar, de rollen komen uit de plugin `roles`_ (29 november 2026): de regels voor zuinig werken en de grenzen staan nu in de plugin, en het hoofdstuk _Working efficiently_ is uit `AGENTS.md`; de regel op de belasting blijft in _Builders on the load_.
