# Een run met de wachtpagina slaagt met een waarschuwing, en de derde op rij is rood

- **Datum:** 31 december 2026
- **Besluit:** een run met de wachtpagina slaagt met een waarschuwing, en de derde op rij is rood (#3032).
  - Elke volgende run met de wachtpagina is ook rood, tot er weer een geslaagde meting is.
  - De run telt met het bestandje `lighthouse-wait-page`, dat alleen de datum en het aantal bevat.
    Een run die stopt voordat hij de wachtpagina kreeg of cijfers bewaarde, laat niets achter en verandert de telling niet.
    Een run met cijfers begint de telling opnieuw, ook als een vaste controle faalt.
- **Waarom:** de wachtpagina is geen fout van de site en we kunnen er niets aan doen.
  Een mail ongeveer elke zesde dag leert je de mails te negeren.
  Meet de controle drie runs niet, dan is dat wel iets om te weten.
  Of de site bereikbaar is, bewaakt de controle van buitenaf al.
- **Alternatieven:**
  - Meten op een build in CI, met verzonnen gegevens: geen wachtpagina en vaste maten.
    Maar het meet niet wat bezoekers van de host krijgen (compressie, headers, antwoordtijd), en het kost een database en een build in de workflow.
  - Een andere User-Agent: dat omzeilt de beveiliging van de host, en dat doen we niet.
  - De meting van de site stoppen: dan verliezen we de tijden en de controle van wat echt online staat.
  - Niets veranderen: ongeveer één rode run op zes zonder reden.
  - Voor de telling de geschiedenis van de runs in GitHub lezen: die zegt niet waarom een run slaagde of faalde.
