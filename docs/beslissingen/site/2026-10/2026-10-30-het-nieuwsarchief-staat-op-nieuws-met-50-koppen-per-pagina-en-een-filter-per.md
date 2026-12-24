# Het nieuwsarchief staat op `/nieuws`, met 50 koppen per pagina en een filter per bron

- **Datum:** 30 oktober 2026
- **Besluit:** `/nieuws` toont alle koppen die we hebben opgehaald (relevant, niet verborgen, van een bron die aanstaat, geen podcast), met 50 per pagina, de nieuwste eerst en zonder indeling per dag.
  Er is een filter per bron (`?bron=<slug>`) en paginering (`?pagina=N`), zoals bij `/podcasts`.
  De homepage linkt ernaar met "Alle koppen", onder de koppen in de kaart Laatste nieuws.
  Het menu verandert niet tot de opbouw van de site is vastgesteld (#431).
- **Waarom:** de homepage houdt de laatste weken, en wie verder terug wil, heeft een archief nodig.
  Dezelfde onderdelen en adressen als de podcasts houden de site voorspelbaar en besparen werk.
  50 per pagina geeft minder pagina's dan 25, en elke regel toont zijn eigen dag, dus een indeling per dag is overbodig.
  Een bron met een vaste `slug` houdt zijn adres als de naam verandert.
- **Gevolg:** elke bron in de seed die koppen kan hebben, heeft een vaste `slug`; het forum niet, want dat heeft discussies en geen koppen.
  De seed zet de `slug` ook bij een bron die al in het register staat zonder.
  Een bron zonder `slug` staat niet in het filter, maar haar koppen staan wel bij "Alle bronnen".
  Een nieuwe kop schuift de inhoud van de pagina's op (pagina 2 van gisteren is pagina 3 van vandaag).
  Dat is zo bij elk archief en niet te voorkomen met adressen met een paginanummer; de bron en het filter blijven wel vast.
  `nieuws` staat bij de gereserveerde adressen voor een artikel van de redactie.
- **Alternatieven:** laden met "Laad meer", zoals de homepage (geen vaste adressen, terwijl het issue ze vraagt).
  Een indeling per dag (langere pagina's met kopjes die weinig toevoegen).
  Een grens van 12 maanden (oudere koppen verdwijnen van de site terwijl ze in de database staan).
  Meteen een plek in het menu (de opbouw is nog niet gekozen).
- **Later:** zie _Op `/nieuws` kies je bronnen met selectievakjes in een fieldset_: het filter per bron is een groep selectievakjes met een knop "Toon", en "Alle bronnen" als link vervalt.
  `?bron=<slug>` mag vaker voorkomen, en zonder `bron` zijn het alle bronnen.
- **Later:** zie _De site heeft vier onderdelen: Nieuws, Wedstrijden, Statistieken en Forum_ (31 oktober 2026): het archief krijgt een plek in de balk met subpagina's van Nieuws, onder de naam Archief.
- **Later:** zie _De homepage en het nieuws zijn twee pagina's, en het forum staat bovenaan de zijbalk van de homepage_ (1 november 2026): `/nieuws` heet "Nieuws" in plaats van "Nieuwsarchief", de homepage linkt met "Alle nieuws", en de zijbalk heeft ook een artikel van de redactie en de podcasts.
