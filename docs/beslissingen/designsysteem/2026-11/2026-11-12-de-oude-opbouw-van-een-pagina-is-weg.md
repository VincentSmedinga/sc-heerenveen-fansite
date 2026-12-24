# De oude opbouw van een pagina is weg

- **Datum:** 12 november 2026
- **Besluit:** er is één opbouw van een pagina: `Page.Main` met of zonder `areas` (#206, #1182).
  - **Weg:** `Page.Sidebar`, `Page.Body` als raster met kolommen, de eigenschappen `intro`, `wide`, `narrow`, `split`, `start` en `sticky`, de tokens `--hf-content-max-width-wide`, `--hf-page-max-width-wide`, `--hf-content-max-width-broad` en `--hf-sidebar-width-narrow`, en de regels met `:has()` en de subgrid in `page.css`.
  - **`Page.Body`** is een ruimte van één spoor: 38 rem breed en gecentreerd onder 52 rem, 64 rem breed vanaf 52 rem.
    Een `Page.Main` zonder `areas` is één kolom van 38 rem, aan het begin; met `areas` is hij zo breed als de pagina.
  - **Elke pagina is 64 rem breed**, ook die van het beheer met een tabel.
- **Gemeten:** op de gebouwde site met de verzonnen gegevens van de toegankelijkheidscontrole, ingelogd als eigenaar, op alle 40 pagina's van het beheer, bij 1440, 1280, 1100, 1024, 900, 400 en 320 pixels.
  Geen pagina scrolt opzij, en geen tabel heeft een eigen scrollgebied nodig.
  De breedste tabel van Kwaliteit is `/beheer/kwaliteit` met 611 pixels van de 978 die de pagina heeft; de andere tabellen van Kwaliteit zijn 565 pixels of smaller.
  De breedste tabel van het beheer is het verslag van een bekerwedstrijd met 914 pixels, daarna Bezoek met 836.
  Met de echte gegevens zijn de namen langer dan de verzonnen, dus kijk bij een tabel die breder wordt opnieuw (een tabel mag in zijn eigen scrollgebied scrollen, 1.4.10).
- **Waarom:** de oude opbouw had zes verdelingen met regels met `:has()` die elkaar raakten, en niemand gebruikte ze meer sinds #1180 en #1181.
  Een pagina van 84 rem was breder dan de kop, het menu en de voet.
- **Alternatieven:** de oude opbouw laten staan voor een volgende pagina (dode CSS die elke wijziging moet meedragen); `Page.Main` zonder `areas` ook 64 rem breed maken (dan worden de tekstpagina's te breed om te lezen).
- **Later:** de beslissingen _De inhoud staat in een smallere kolom, met plaats voor een zijbalk_, _Page.Body is het raster, met een hoofdkolom en een zijbalk_, _Een pagina van 64 rem, met kolommen van 36, 4 en 24 rem_, _De hoofdkolom is 38 rem, met 2 rem ruimte naast de zijbalk_, _De kaarten van een zijbalk staan standaard onder elkaar, naast elkaar is een optie_, _De tweede kolom begint bij 52 rem, voor alle pagina's met een zijbalk_, _Een pagina kan breed zijn, met een hoofdkolom van 58 rem en de zijbalk van 24 rem_ en _Een brede pagina zonder zijbalk vult de hele breedte_ gelden niet meer.
- **Later:** sinds 30 november 2026 staat elke tabel in een vlak dat opzij schuift als ze niet past (#1782); zie _Een tabel die niet past verbergt een kolom en wordt niet krapper_.
