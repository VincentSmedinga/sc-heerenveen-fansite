# Elk kerngetal staat in een eigen kaart, en de kaarten wrappen

- **Datum:** 11 november 2026
- **Besluit:** in `KeyFigures` (#1080) staat elk getal in een eigen kaart: een `li` met de klasse `hf-card`, dus het vlak, de rand en de hoeken van `Card`, met minder binnenruimte.
  De kaarten delen de breedte en lopen door naar een volgende regel als ze niet passen: vier naast elkaar op een breed scherm, op een telefoon twee aan twee.
  Het getal is groter en vetter (`--hf-key-figure-font-size` en `--hf-key-figure-font-weight`, 800 zoals in het ontwerp, een gewicht dat `weight-css.test.ts` daarom toestaat) en heeft cijfers van gelijke breedte; het woord heeft het gewicht van een naam en de regel is klein en rustig.
- **Waarom:** het ontwerp toont kerngetallen als losse kaarten.
  De losse getallen in één vlak waren vlakker en leken niet op dat ontwerp.
- **Alternatieven:** `Card` als element van de lijst (de kaart kan geen `li` zijn); één vast raster van twee kolommen (dat wordt één rij op een breed scherm, en een getal als "1,26" past dan niet naast een tweede op een smalle kolom).
- **Later:** vervangt de lijst zonder kaarten en het vaste raster uit de beslissing hierboven, "Kerngetallen zijn een lijst met één zin per getal, en alleen het getal is groot".
  Het gewicht 800 komt erbij naast de gewichten 400 tot 700 en 900 uit de beslissing over de gewichten per bedoeling; `weight-css.test.ts` staat het toe, en het lettertype heeft het gewicht al.
- **Later:** zie _Elk groot getal is 700, en het gewicht 800 verdwijnt_: het getal is 700, `--hf-key-figure-font-weight` bestaat niet meer en `weight-css.test.ts` staat 800 niet meer toe.
- **Later:** zie _Een compacte rij kerngetallen zet er vier naast elkaar vanaf 28 rem_ (23 december 2026).
