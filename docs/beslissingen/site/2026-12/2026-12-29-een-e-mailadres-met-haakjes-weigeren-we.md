# Een e-mailadres met haakjes weigeren we

- **Datum:** 29 december 2026
- **Besluit:** we weigeren `(` en `)` in een e-mailadres, in `isMailbox` en in `normaliseEmail`.
  De naam vóór `<` en `>` mag wel haakjes hebben, zoals in `Fansite (1997) <naam@example.org>`.
- **Waarom:** nodemailer leest tekst tussen haakjes als commentaar.
  De mail ging dan naar een ander adres dan we controleerden en bewaarden.
  Zo bereikten twee adressen die er verschillend uitzien één brievenbus, langs de grens voor aanmeldingen per adres.
- **Gevolg:** een account met haakjes in het adres kan niet meer inloggen.
  We zetten die accounts niet om.
- **Alternatieven:** alleen de teksten over `EENVELOPE` verbeteren; dan blijft het verschil tussen ons adres en dat van de mail bestaan.
