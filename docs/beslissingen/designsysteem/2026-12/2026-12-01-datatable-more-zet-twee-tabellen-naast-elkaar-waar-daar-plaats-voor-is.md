# `DataTable.More` zet twee tabellen naast elkaar waar daar plaats voor is

- **Datum:** 1 december 2026
- **Besluit:** met `beside` staan de twee tabellen in een `DataTable.More` naast elkaar vanaf een blok van 34,25rem, en daaronder onder elkaar (#1816).
  - **Naast elkaar** zijn ze even breed, met de middelste stap ertussen, en staat de legenda over de hele breedte onder beide.
  - **De ruimte** in de cellen blijft die van elke tabel, dus de namen van de rijen moeten kort zijn.
  - **De volgorde** blijft die van de broncode, en de ene knop "Toon meer" geldt voor allebei.
  - **Gebruik:** Hoe de wedstrijden verlopen op de themapagina Seizoen.
    Op Cijfers staan de tabellen onder elkaar, zoals eerst.
- **Waarom:** de twee tabellen hebben dezelfde kolommen en horen bij één knop en één legenda.
  De brede kolom is op een breed scherm 558 pixels van binnen.
  Met de rijen "Wij" en "Zij" vraagt de breedste tabel van Seizoen 266 pixels voordat een woord moet breken, gemeten met verzonnen gegevens; cijfers van twee getallen maken haar niet breder.
  Twee even brede kolommen met 16 pixels ertussen vragen dus 548 pixels, en dat is 34,25rem.
  Met de lange namen vroeg ze 298 pixels, en paste het paar niet.
- **Nadeel:** van de breedte waarop Seizoen twee kolommen krijgt tot een scherm van ongeveer 1050 pixels is de brede kolom smaller, en staan de tabellen onder elkaar.
- **Alternatieven:** minder ruimte in de cellen, zoals in `DataTable.Group` (zie _Een tabel die niet past verbergt een kolom en wordt niet krapper_); naast elkaar kolommen achter "Toon meer" verbergen (een brede kaart toont dan minder); `DataTable.Group` (die laat een tabel niet schuiven); `CardColumns` (zet al vanaf 28rem twee kolommen, te smal voor zes kolommen); elke tabel een eigen knop.
- **Later:** de kaart Hoe de wedstrijden verlopen staat sinds 26 december 2026 op Resultaten en telt daar de wedstrijden van de gekozen competitie (#2700).
  Zie [Hoe de wedstrijden verlopen staat op Resultaten](../../site/2026-12/2026-12-26-hoe-de-wedstrijden-verlopen-staat-op-resultaten.md).
