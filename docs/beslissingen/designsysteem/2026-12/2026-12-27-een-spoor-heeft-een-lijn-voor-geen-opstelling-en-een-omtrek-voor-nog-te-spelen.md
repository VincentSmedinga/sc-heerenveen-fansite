# Een spoor heeft een lijn voor geen opstelling en een omtrek voor nog te spelen

- **Datum:** 27 december 2026
- **Besluit:** een regel van `BarList` kan met `noLineUp` en `toPlay` in zijn `total` twee extra delen in het spoor hebben (#2784).
  - **Volgorde:** het groen, dan grijs, dan geen opstelling, dan nog te spelen.
    Het spoor is zo lang als het gespeelde en het te spelen aantal samen.
  - **Geen opstelling:** een lijn van 2 pixels onder in het spoor, in de grijstint van "Geen opstelling" bij Basis of bank (`--hf-colour-chart-unknown`), zonder het vraagteken.
  - **Nog te spelen:** een omtrek van 1 pixel in dezelfde tint, zonder vulling.
  - **Uitleg:** `BarList.Legend` noemt de twee delen, alleen als ze voorkomen.
  - **Een volle balk bij de speeltijd:** `TopScorersTable` krijgt `whole`, zoals `BarList` die al had.
    Wanneer de tabel balken heeft, verandert niet.
- **Waarom:** de delen verschillen in vorm, dus ook zonder kleur, bij geforceerde kleuren en op papier.
  De lijn en haar tint betekenen op de kaart Basis of bank al hetzelfde.
  Een vraagteken past niet in een smal deel van het spoor.
- **Alternatieven:** een arcering (Basis of bank heeft die bewust niet meer); alleen een andere grijstint (dan is het verschil alleen kleur).
- **Later:** zie _Een ranglijst met een vast geheel heeft altijd staven_ (27 december 2026, #2787): met `whole` heeft `TopScorersTable` nu altijd balken, behalve met een tweede of derde kolom met cijfers.
- **Later:** zie _Geen opstelling is een effen donkerder grijs deel van het spoor_ en _Nog te spelen is een rand aan drie kanten_ (27 december 2026, #2795): de lijn en de omtrek zijn vervangen, behalve dat bij geforceerde kleuren de lijn blijft.
