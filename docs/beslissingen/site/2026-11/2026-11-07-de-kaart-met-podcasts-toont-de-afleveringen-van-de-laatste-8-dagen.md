# De kaart met podcasts toont de afleveringen van de laatste 8 dagen

- **Datum:** 7 november 2026
- **Besluit:** de kaart met podcasts (`EpisodesCard`) toont alleen afleveringen van de laatste 8 dagen, gerekend vanaf nu, tot het aantal van `itemsPerCard`.
  Een aflevering van precies 8 dagen oud staat er nog in.
  Zonder afleveringen staat er "We hebben de laatste 8 dagen geen podcastafleveringen gevonden." en blijft de link "Alle podcasts".
- **Waarom:** de projecteigenaar wil op de homepage en bij het nieuws alleen verse afleveringen zien.
  Een aflevering van weken oud is geen nieuws meer.
  8 dagen dekt een wekelijkse podcast.
- **Alternatieven:** altijd de vijf nieuwste tonen (zoals eerder).
  Een venster van 7 dagen (mist een wekelijkse aflevering die iets later komt).
- **Later:** dit vervangt het deel van _De homepage en het nieuws zijn twee pagina's, en het forum staat bovenaan de zijbalk van de homepage_ (1 november 2026) en van _Het blok op de homepage staat in de zijbalk onder het forum_ in `docs/beslissingen/importer/` (24 oktober 2026) dat zegt dat de kaart de nieuwste afleveringen toont zonder grens in de tijd.
- **Later:** zie _Op Nieuws staat geen kaart met podcasts_ (24 december 2026, #2546): `/nieuws` heeft die kaart niet meer.
