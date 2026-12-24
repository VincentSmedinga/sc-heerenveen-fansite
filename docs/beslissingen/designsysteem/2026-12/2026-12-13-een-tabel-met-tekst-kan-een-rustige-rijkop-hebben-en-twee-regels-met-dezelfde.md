# Een tabel met tekst kan een rustige rijkop hebben, en twee regels met dezelfde rijkop

- **Datum:** 13 december 2026
- **Besluit:** een `DataTable` met `appearance="text"` krijgt twee opties (#2059).
  - `quiet` op de eerste kolom: de rijkoppen zijn klein, niet vet en in de rustige kleur.
    Het blijven rijkoppen.
  - `id` op een regel: twee regels met dezelfde `header` blijven uit elkaar, ook na sorteren.
    Zonder `id` doet de `header` dat, zoals eerst.

  In een regel met een rustige rijkop breekt de naam van een speler in een cel alleen tussen woorden, zoals in een rijkop.
  Past de tabel dan niet, dan schuift ze in haar eigen blok.

- **Waarom:** in de tabel met alle hattricks gaat het om de speler en de wedstrijd, en de datum staat vooraan.
  Twee spelers kunnen in dezelfde wedstrijd een hattrick maken, en dat is gebeurd.
  Die twee regels hebben dezelfde datum.
  Op een telefoon van 320 pixels breed brak een lange naam midden in een woord.
- **Alternatieven:** namen in elke cel van elke tabel met tekst zo laten breken, maar dat verandert tabellen waar niemand om vroeg; de halfvette rijkop van andere tabellen; de speler als rijkop, maar de datum staat in de eerste kolom; de naam van de speler achter de datum zetten, dan staat hij er twee keer; een eigen tabel in de site.
