# Elke kaart op de homepage toont vijf items, uit één gedeelde waarde

- **Datum:** 25 oktober 2026
- **Besluit:** elke kaart met een lijst op de homepage toont standaard vijf items, uit één gedeelde waarde, `itemsPerCard` in `apps/site/src/items-per-card.ts`.
  De kaarten met nieuws, discussies en podcasts gebruiken die, en een kaart met een lijst die later bijkomt ook.
  De importer bewaart de vijf nieuwste discussies in plaats van vier.
  De pagina `/podcasts` houdt zijn eigen paginering (25 per pagina) en filter.
- **Waarom:** de kaarten wisselden (twee weken, vier, vier) en horen op een rij gelijk te zijn.
  Eén waarde houdt ze gelijk.
- **Hoe:** het aantal van de importer, `discussionsToKeep` in `apps/importer/src/read-forum.ts`, is een eigen waarde: de importer en de site delen geen code, en de importer mag niet minder bewaren dan de site toont.
- **Alternatieven:** per kaart een eigen aantal, zoals nu; ook `/podcasts` op vijf zetten (meer pagina's voor dezelfde afleveringen).
- **Later:** het nieuws begint sinds 25 oktober 2026 met tien koppen en laadt er vijf bij; de kaarten met discussies en podcasts blijven op vijf.
  Zie _De nieuwskaart begint met tien koppen_.
- **Later:** zie _De homepage en het nieuws zijn twee pagina's, en het forum staat bovenaan de zijbalk van de homepage_ (1 november 2026): de kaarten met discussies en podcasts op de homepage en de kaart met podcasts op `/nieuws` tonen vijf items, uit `itemsPerCard`; de toegestane maten zijn 5, 10, 20 en 50 (`listSizes`).
- **Later:** zie _Op Nieuws staat geen kaart met podcasts_ (24 december 2026, #2546): `/nieuws` heeft die kaart niet meer.
