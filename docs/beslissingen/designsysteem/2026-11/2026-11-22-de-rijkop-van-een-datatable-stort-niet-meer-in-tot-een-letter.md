# De rijkop van een DataTable stort niet meer in tot één letter

- **Datum:** 22 november 2026
- **Besluit:** de rijkop en de kop van de eerste kolom van een `DataTable` houden `overflow-wrap: anywhere` en krijgen `hyphens: auto` en een minimale breedte van `2em`.
  Woorden breken eerst op spaties, en alleen een woord dat langer is dan de kolom, zoals een pad, breekt midden in het woord.
  De `2em` is een ondergrens, geen doel: bij een grotere waarde scrolden andere tabellen (zoals /wedstrijden/cijfers) bij 320 pixels zijwaarts.
  Of een tabel leesbaar blijft, hangt aan zijn kolommen: bij de telling zijn dat er drie met één woord in de kop, en de e2e-test meet dat de rijkop er niet meer dan vier regels voor nodig heeft.
  Een lang woord als "doelpuntental" breekt op een lettergreep, want de rijkop heeft ook `hyphens: auto`.
- **Waarom:** bij `anywhere` telt elke letter als een plek om af te breken, dus een tabel waarvan de andere kolommen niet afbreken drukte de eerste kolom samen tot één letter (de kaart "Punten", #1561).
- **Alternatief:** de regel laten staan en alleen die ene tabel aanpassen.
- **Later:** sinds 1 december 2026 gelden `anywhere` en de automatische koppeltekens niet in een `DataTable.More` met alle kolommen, geopend of zonder JavaScript; zie _Een naam in een tabel breekt alleen tussen woorden, en de tabel schuift_ (#1813).
  Voor elke andere tabel blijft de regel gelden.
- **Later:** sinds 27 december 2026 breekt een dichte `DataTable.More` alleen nog midden in een woord als ze een kolom kan verbergen; zie _Alleen een tabel met een verborgen kolom breekt een naam midden in een woord_.
- **Later:** sinds 27 december 2026 geldt `anywhere` niet in een blok smaller dan 14 keer de lettergrootte; zie _Met grote tekst in een smal blok blijft een woord in de eerste kolom heel_.
