# Elke tabel op de publieke site heeft dezelfde ruimte opzij

- **Datum:** 30 december 2026
- **Besluit:** elke cel van een tabel op de publieke site heeft `--hf-space-s` (8 pixels) opzij, op elke breedte en ook bij grote tekst (#2976).
  Past een tabel niet, dan verandert de opzet, in deze volgorde van voorkeur:
  - onder elkaar zetten of korter schrijven;
  - een kolom achter "Toon meer";
  - opzij schuiven in het eigen vlak, alleen als het niet anders kan.
- **Waarom:** tabellen zien er dan overal hetzelfde uit, en twee getallen houd je uit elkaar.
- **Nadeel:** op een smalle telefoon zie je in vier tabellen minder kolommen, en sommige kaarten worden langer.
- **Alternatieven:** de uitzonderingen voor 320 pixels en grote tekst houden; ook het beheer ruimer maken; een kolom verbergen zonder knop, zodat de gegevens nergens meer staan.
- **Gevolg:** het beheer blijft compact, en op papier gelden de eigen regels.
  De kaart Basisspelers per positie valt buiten dit besluit.
  Die krijgt een eigen ontwerp.
- **Keuzes bij het bouwen:**
  - Speeltijd per speler en Spelers bij Europa zetten de assists op `'narrower'` en de doelpunten op `'narrowest'`.
  - Doelpuntenmakers zet de minuten per doelpunt op `'narrowest'`, en de jaren van Scheidsrechters in Nederland ook.
  - Speelmoment schrijft op een smalle kaart de dag kort, met een nieuw veld `abbreviation` op een rij van `DataTable`.
    Een schermlezer hoort de hele naam.
  - De tabellen van `DataTable.Group pair` houden de gewone tekst en ruimte, en staan op een telefoon onder elkaar.
  - Een tabel van een groep is minstens 7,75rem breed, en zonder `rowLength` staat elke tabel in een vlak dat opzij schuift als ze niet past.
  - Opvallende uitslagen zet de uitslagen onder de club als het blok smaller is dan 17em.
  - Een test leest de CSS van elk onderdeel dat een tabel toont, en faalt op elke regel die een cel opzij minder ruimte geeft, buiten een lijst met de reden erbij.
- **Later:** zie _Past een tabel niet of breekt een woord verkeerd, dan verandert de opzet en niet de ruimte_ (30 december 2026): een groep met `roomy` vraagt 8,5rem per tabel, en Opvallende uitslagen zet onder 13em de plaats boven de club.
- **Later:** zie _Onder het seizoensveld staan de plekken met concurrentie als balken_ (30 december 2026): de tabel van de basisspelers per positie is weg, en haar uitzondering ook.
