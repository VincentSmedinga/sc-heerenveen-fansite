# De bestaande cijfers van de teller worden weggegooid

- **Datum:** 22 december 2026
- **Besluit:** de migratie laat de tabellen met hun rijen vallen, bij de eerste start na de deploy.
  De eigenaar kan de vijf tabellen met tellers (`page_views`, `daily_visitors`, `page_transitions`, `browser_visitors`, `visit_exclusions`) vóór de deploy exporteren, naar een bestand buiten de repository en buiten `public_html`; de beschrijving van de pull request zegt hoe.
  Het zout en de kenmerken (`visitor_salts`, `visitor_hashes`) gaan in elk geval mee weg.
- **Waarom:** de tabellen bevatten tellers vanaf 26 oktober 2026 op acceptatie, van de redactie en van bots en bezoekers die we niet kunnen scheiden, en op productie staat nog niets.
  De dumps van de back-up houden ze standaard 14 dagen, als die op de host draait.
- **Alternatieven:** de tabellen houden en alleen de code weghalen (de cijfers zijn niet betrouwbaar en het zout blijft in de database); de cijfers eerst verplicht exporteren (niemand gebruikt ze).
