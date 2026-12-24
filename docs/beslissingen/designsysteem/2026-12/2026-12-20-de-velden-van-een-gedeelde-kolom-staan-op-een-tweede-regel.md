# De velden van een gedeelde kolom staan op een tweede regel

- **Datum:** 20 december 2026
- **Besluit:** staat een rij van een `InputTable` met `oneLine` op één regel, dan komen de velden van `shared` kolommen op een tweede regel eronder (#2227).
  De andere velden en de knoppen staan op dezelfde plek als in de andere rijen.
  - **Een korte naam met meer voor een schermlezer:** een kolom kan `spoken` krijgen, woorden na de zichtbare naam, zoals "Nr." met "(rugnummer)".
  - **Smallere kolommen:** `width: 'digits'` is er voor twee cijfers en `width: 'compact'` voor een keuze van één kort woord.
    Andere formulieren veranderen niet.
- **Waarom:** op dezelfde regel bleef voor de naam ongeveer 9 tekens over.
- **Alternatieven:** alle velden op één regel houden.
