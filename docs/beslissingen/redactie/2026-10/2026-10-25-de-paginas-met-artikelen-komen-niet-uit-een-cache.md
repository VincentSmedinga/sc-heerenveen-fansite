# De pagina's met artikelen komen niet uit een cache

- **Datum:** 25 oktober 2026
- **Besluit:** de kaart op de homepage en de pagina van een artikel lezen de database bij elk bezoek, zonder de cache van vijf minuten die de koppen hebben.
  Een artikel dat verschijnt of wordt ingetrokken, staat er dus meteen.
- **Waarom:** een fout in een artikel moet meteen weg kunnen, en de vraag is één opzoeking in een index (`articles_published_at_idx` voor de kaart, de unieke `slug` voor de pagina).
  Met een cache zou de eigenaar vijf minuten lang een artikel zien dat hij al introk.
- **Alternatieven:** vijf minuten cachen zoals de koppen (minder vragen, maar het artikel is niet meteen weg); de kaart wel en de pagina niet cachen (een ingetrokken artikel blijft dan bereikbaar via zijn adres).
- **Hoe:** een fout bij het lezen van het nieuwste artikel laat alleen de kaart weg en komt in het logboek; de homepage toont het nieuws gewoon.
  Een fout bij het lezen van de pagina van een artikel geeft de foutpagina, zoals bij `/podcasts`.
- **Later:** zie _Een openbare pagina zegt met één regel dat een deel niet lukt_ (23 december 2026, #2449): de pagina zegt het nu ook.
