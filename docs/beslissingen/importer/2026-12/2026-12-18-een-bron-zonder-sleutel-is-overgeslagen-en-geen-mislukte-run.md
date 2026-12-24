# Een bron zonder sleutel is overgeslagen en geen mislukte run

- **Datum:** 18 december 2026
- **Besluit:** een bron die de import niet kan lezen omdat zijn instelling ontbreekt, zoals de sleutel van de YouTube Data API, krijgt een rapport `error` met `notConfigured` (#18).
  Het rapport staat met zijn reden in het logboek en in `last_error` van de feed.
  Het telt niet als mislukte run: `failures_in_a_row` blijft 0, de feed krijgt geen `retry_at`, en de mail over een import die blijft falen komt er niet van.
- **Waarom:** een omgeving zonder sleutel, zoals een computer van een ontwikkelaar, is niet kapot, en een mail na drie runs of een uitstel van een dag nadat de sleutel er is, helpt niemand.
  Het rapport `error` bestaat al in de tabel `import_results`, dus er is geen migratie nodig.
- **Alternatieven:** een eigen uitkomst `skipped` (een nieuwe waarde in de enum van `import_results.outcome` en dus een migratie); de bron als gewone fout laten tellen.
