# De betaalmuur herkent de adapter per bron

- **Datum:** 23 oktober 2026
- **Besluit:** bij VI geldt een bericht als betaald als het de categorie `https://www.vi.nl/pro` heeft.
  De Leeuwarder Courant blijft het element `<premium>` gebruiken.
  De adapter kiest het teken aan de hand van het domein van de bron.
- **Waarom:** de Leeuwarder Courant en VI zeggen het op een andere manier, en een feed zonder zo'n teken heeft geen betaalmuur.
  De categorie is alleen een teken; we bewaren haar niet (zie "De importer bewaart alleen wat we mogen tonen").
- **Alternatieven:** de link controleren op `/pro/`; dat werkt nu ook, maar de categorie is bedoeld om dit te zeggen en de link kan veranderen.
