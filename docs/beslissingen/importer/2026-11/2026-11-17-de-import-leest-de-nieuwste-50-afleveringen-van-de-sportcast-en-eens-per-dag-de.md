# De import leest de nieuwste 50 afleveringen van de Sportcast en eens per dag de hele afspeellijst

- **Datum:** 17 november 2026
- **Besluit:** elke run leest de nieuwste 50 afleveringen van de afspeellijst (1 punt) en vraagt de duur van die 50 op met `videos.list` (1 punt).
  De eerste run die vindt dat het meer dan 24 uur geleden is, leest de hele afspeellijst opnieuw, ververst titel, tijd en duur van alles wat we bewaren en verwijdert wat er niet meer in staat (privé gezet of verwijderd) (#18).
  Een video die privé of verwijderd is, wordt nooit een aflevering.
  Het tijdstip van de laatste hele ronde is de oudste `last_seen_at` van de afleveringen van de bron die een redacteur niet verborg: een hele ronde raakt elke aflevering, dus er is geen tabel of kolom voor nodig.
  Er wordt niets bewaard als één verzoek van de ronde mislukt, en een afspeellijst die leeg terugkomt, haalt niets weg.
- **Waarom:** de voorwaarden van de API eisen verversen of verwijderen binnen 30 dagen, en een aflevering die Omrop Fryslân terugtrekt, moet ook bij ons verdwijnen.
  Zo is geen gegeven van YouTube ouder dan een dag, ruim binnen die 30 dagen, voor hoogstens 10 punten van het quotum van 10.000 per dag bij een afspeellijst van zo'n 220 afleveringen.
  Half een afspeellijst bewaren zou een aflevering die op een volgende pagina staat laten lijken op een verwijderde.
- **Alternatieven:** alleen de nieuwste afleveringen lezen en oude laten staan (breekt de regel van 30 dagen); het tijdstip van de ronde in een eigen kolom (een migratie voor iets wat de afleveringen al zeggen).
- **Later:** sinds 19 december 2026 verdwijnt ook een video die verborgen wordt (zie _Een verborgen video van de Sportcast komt niet op de site_).
