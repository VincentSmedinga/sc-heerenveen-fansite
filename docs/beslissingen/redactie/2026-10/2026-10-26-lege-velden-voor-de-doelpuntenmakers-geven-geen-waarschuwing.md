# Lege velden voor de doelpuntenmakers geven geen waarschuwing

- **Datum:** 26 oktober 2026
- **Besluit:** staan `goals1` en `goals2` van een gespeelde wedstrijd allebei leeg, dan zijn de doelpuntenmakers nog niet ingevuld.
  De import bewaart er dan geen en schrijft geen waarschuwing, ook als de uitslag doelpunten heeft.
  Staat er in één veld iets, dan klopt het aantal met de uitslag of niet, en bij een verschil volgt de waarschuwing.
- **Waarom:** Wikipedia vult de doelpuntenmakers vaak uren of dagen na de uitslag in.
  Een waarschuwing elk uur over iets wat nog moet komen, maakt het logboek onleesbaar en de echte waarschuwingen onzichtbaar.
- **Alternatieven:** altijd waarschuwen als de uitslag doelpunten heeft zonder doelpuntenmakers (te veel ruis); pas waarschuwen na een aantal dagen (meer code voor weinig winst).
