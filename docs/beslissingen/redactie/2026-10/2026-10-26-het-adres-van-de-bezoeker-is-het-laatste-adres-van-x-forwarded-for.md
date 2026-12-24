# Het adres van de bezoeker is het laatste adres van `X-Forwarded-For`

- **Datum:** 26 oktober 2026
- **Besluit:** het adres komt uit de header `X-Forwarded-For`, het laatste adres erin, en alleen als het een openbaar IP-adres is.
  Een adres van de computer zelf of van een privé-netwerk (`127.0.0.0/8`, `::1`, `10.0.0.0/8`, `172.16.0.0/12`, `192.168.0.0/16` en meer) telt niet als bezoeker; de paginaweergave telt wel.
  `::ffff:203.0.113.7` is `203.0.113.7`.
- **Waarom:** de host start de app met `lsnode.js` van LiteSpeed, en de verbinding komt van de host zelf.
  Next.js vult zelf `X-Forwarded-For` met het adres van de verbinding als de header er niet is, dus zonder de controle zou elke bezoeker `127.0.0.1` zijn.
  Wat een bezoeker zelf in de header zet, staat vóór het adres dat de host toevoegt; het laatste adres is dus het zijne, als de host toevoegt.
- **Nog niet gecontroleerd op de host:** we hebben bij het bouwen geen toegang tot de hosting.
  Stuurt de host de header niet, of een andere, dan telt de site de weergaven en geen bezoekers (`daily_visitors` blijft 0).
  `docs/acceptatieomgeving.md` (_Bezoekers tellen_) zegt hoe je dat op acceptatie ziet.
- **Later:** gecontroleerd op 23 november 2026: de host stuurt `X-Forwarded-For` mee, dus `daily_visitors` blijft niet op 0.
  `docs/acceptatieomgeving.md` zegt nu hoe je een telling naast het logboek van de host legt.
- **Alternatieven:** het eerste adres in de header (een bezoeker kan het zelf zetten); een andere header zoals `X-Real-IP` (we weten niet of de host hem stuurt); alleen de browsertekst (alle bezoekers met dezelfde browser tellen als één).
- **Later:** sinds 22 december 2026 telt de site niet meer zelf (zie _De site telt zelf geen bezoeken meer_ in `redactie/`): de site leest het adres van de bezoeker niet meer.
- **Later:** de regel geldt weer voor de route `/stats`: zie _De site telt met GoatCounter, via een eigen baken_ (22 december 2026).
  Zonder openbaar adres stuurt de route nu niets door.
