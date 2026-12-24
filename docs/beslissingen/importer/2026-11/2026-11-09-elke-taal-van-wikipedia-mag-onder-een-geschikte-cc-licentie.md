# Elke taal van Wikipedia mag, onder een geschikte CC-licentie

- **Datum:** 9 november 2026
- **Besluit:** de import mag pagina's van elke taaleditie van Wikipedia lezen, zolang de pagina een geschikte CC-licentie heeft (nu CC BY-SA 4.0).
  We halen ze op met de bestaande fetcher en alleen via `/wiki/<pagina>?action=raw`.
  Welke pagina's we lezen, staat per seizoen in een vaste lijst in de code (`footballBoxPages` in `apps/importer/src/read-football-box.ts`, en `europaLeaguePage`).
  De bronvermelding noemt de taal: `wikipedia_pages.language` bewaart haar (`nl` of `en`), en de site schrijft "(Engelse Wikipedia)" achter de pagina en linkt naar die Wikipedia.
- **Waarom:** de Engelse Wikipedia heeft de datum, de uitslag en de doelpuntenmakers van wedstrijden die de Nederlandse niet heeft, onder dezelfde licentie en met dezelfde regels.
- **Alternatieven:** een besluit voor elke pagina (te veel werk voor dezelfde licentie); alleen de Nederlandse Wikipedia (de gaten van 2007 tot 2010 blijven).
- **Later:** dit vervangt _De vier Europa League-wedstrijden van 2012/13 komen van de Engelse Wikipedia_ (3 november 2026), waar de Engelse Wikipedia een uitzondering was voor dat ene seizoen, en het deel van _Wedstrijdgegevens komen van de Nederlandse Wikipedia, voor het eerste mannenelftal_ (25 oktober 2026) dat alleen de Nederlandse noemt.
