# Een rand van 1 pixel op de gesloten iPhone Duo

- **Datum:** 30 december 2026
- **Besluit:** op de gesloten iPhone Duo krijgen de balken rechts een rand van 1 pixel: in de kleur van de kop naast de header en het hoofdmenu, en in de kleur van de onderrand naast "Op deze pagina".
  De regel geldt alleen onder `@media (device-width: 466px) and (device-height: 678px) and (width: 382px)`.
  De strook naast de pagina blijft zoals Safari haar tekent.
- **Waarom:** alleen de gesloten Duo mag hem krijgen, en Safari heeft geen instelling voor die strook.
- **Nadeel:** dit herkent een apparaat.
  `device-width` is verouderd in de standaard, en bij inzoomen of na een wijziging in Safari valt de rand weg, wat niets stukmaakt.
  Gecontroleerd in de simulator, rechtop gesloten en open; gesloten op zijn kant niet.
- **Alternatieven:** een blauwe strook (verandert overal de achtergrond van de pagina); een vaste lijn van 4 of van 8 pixels (kleurt de hele strook).
