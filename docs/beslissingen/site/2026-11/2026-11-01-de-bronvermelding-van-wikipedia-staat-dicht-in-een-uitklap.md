# De bronvermelding van Wikipedia staat dicht in een uitklap

- **Datum:** 1 november 2026
- **Besluit:** de volledige vorm van `WikipediaCredit` is een `details` met een `summary` die "Bron: Wikipedia" zegt, en staat dicht voor elke pagina, ook als er maar één is (de projecteigenaar, 1 november 2026).
  De uitklap heeft de licentie "CC BY-SA 4.0" met zijn link, de pagina's met hun links, "Laatst gelezen op …" en de zin dat onze gegevens ook CC BY-SA 4.0 zijn.
  De `summary` heeft geen link, want een klik doet dan twee dingen.
  De korte vorm (`compact`) verandert niet.
- **Waarom:** op Tegenstanders staat een link naar elk seizoen, en de bronvermelding was langer dan de lijst erboven.
  "Bron: Wikipedia" is zonder klik te zien, zoals principe 4 van de Redactie vraagt, en de licentie en de pagina's zijn één klik verder.
  Eén vorm is makkelijker te leren dan een vorm die afhangt van het aantal pagina's.
- **Hoe:** een gewone `details`, zonder script: het werkt met het toetsenbord (Enter en spatie), een schermlezer meldt dat hij is in- of uitgeklapt en de browser zoekt ook in de dichte tekst.
  Het pijltje is het icoon `arrow-down` in de kleur van de metatekst; het draait een halve slag als hij open is, met de tijden van de beweging, dus bij "minder beweging" klapt het om zonder te draaien.
  De regel van de `summary` is minstens 44 pixels hoog om te raken met een duim.
  De controle op de pagina's (`checkPage`) klapt elke `details` open voor axe, want axe slaat ingeklapte tekst over.
- **Alternatieven:** alleen inklappen bij veel pagina's (twee vormen om te leren, en de grens is willekeurig); "Bron: Wikipedia (CC BY-SA 4.0)" met een link in de `summary` (een klik doet twee dingen); de pagina's weglaten (de licentie vraagt een aanduiding van de auteurs, en die staat in de link naar het artikel).
- **Later:** zie _De uitklap van de bronvermelding van Wikipedia gaat zacht open en dicht_.
  De uitklap springt niet meer, maar gaat over met zijn hoogte en zijn doorzichtigheid.
- **Later:** zie _Op papier staan uitklappers en ingekorte lijsten open_ in `designsysteem/` (14 december 2026, #2110): dicht geldt voor het scherm, op papier staat de uitklap open.
- **Later:** zie _`WikipediaCredit` heet `SourcesDisclosure`_ (17 december 2026): `WikipediaCredit` heet nu `SourcesDisclosure`; de props en het gedrag zijn gelijk.
