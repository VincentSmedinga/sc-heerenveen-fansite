# Past een tabel niet of breekt een woord verkeerd, dan verandert de opzet en niet de ruimte

- **Datum:** 30 december 2026
- **Besluit:** elke tabel houdt de ruimte van 8 pixels opzij in elke cel; waar ze niet past of een woord verkeerd breekt, verandert de opzet (#2981).
  - **Verloop op de ranglijst:** de twee helften staan pas naast elkaar als elk 8,5rem heeft (`roomy` op `DataTable.Group`).
  - **Opvallende uitslagen:** in een blok smaller dan 13em staat de plaats boven de clubnaam, en breekt geen woord van een naam.
  - **Na het eerste doelpunt en Doelpunten in een wedstrijd:** de kop heeft een zacht afbreekstreepje, als "doel-punt".
    Dat geldt ook voor "Wed-strijd" bij Toeschouwers.
  - **Vorm, Per speelronde:** de punten gaan als eerste achter "Toon meer" (`'narrowest'`), dan het gemiddelde van het vorige seizoen (`'tiny'`, onder 16rem).
  - **Toeschouwers:** "Nog niet gespeeld", "Niet gespeeld" en "Zonder publiek" mogen over twee regels (`wraps` op de cel).
- **Waarom:** elke tabel houdt dezelfde ruimte tussen de kolommen.
  Onder elkaar zetten, afbreken op een lettergreep of een kolom achter "Toon meer" verliest geen gegevens.
- **Nadeel:** met tekst op 200% wordt Opvallende uitslagen langer, en schuift de tabel 50 pixels op 320 en 10 pixels op 360.
- **Keuzes bij het bouwen:**
  - De tabel van Vorm reikt aan elke kant 8 pixels verder in de uitklapper (`bleed` op `DataTable.More`).
    Zonder die ruimte passen op 375 pixels niet alle vijf kolommen met een heel woord "Ronde": ze vragen 283 pixels en de uitklapper heeft er 275.
  - `DataTable.Group` kreeg een prop en geen nieuwe standaard, zodat de tabellen van Uitblinker zo blijven.
  - De zin onder de legenda van Vorm noemt het vorige seizoen ook als die kolom verborgen is, want hij legt ook de stippellijn van de grafiek uit.
- **Alternatieven:** minder ruimte in de cellen; een streepje in clubnamen; "Eerst" als kop in plaats van "Eerste doelpunt"; op 375 pixels de punten verbergen; een kortere kop dan "Ronde".
