# Pictogrammen zijn zelf getekend, bij een link erachter en bij een knop ervoor

- **Datum:** 25 oktober 2026
- **Besluit:** pictogrammen zijn een kleine set die het designsysteem zelf tekent (SVG in de code), zonder pictogrammenbibliotheek als dependency.
  De set is een pijl naar rechts, een pijl naar links, een envelop, een plus, een zon, een maan en het pictogram voor een externe link.
  Bij een link staat het pictogram achter de tekst, bij een knop ervoor.
  "Vorige" is de uitzondering, omdat zijn pijl naar links wijst.
- **Waarom:** een pictogram achter een link wijst vooruit, naar waar de link heen gaat.
  Een pictogram voor een knop zegt wat hij doet: versturen, meer laden.
  Eén regel voor alle plaatsen houdt het rustig.
  Zelf tekenen houdt de site vrij van verzoeken naar derden en van een dependency met honderden pictogrammen waarvan we er zeven gebruiken, en geeft de site één eigen stijl.
- **Alternatieven:** alle pictogrammen achter de tekst, ook bij knoppen (consistenter op papier, maar de envelop staat dan op een ongebruikelijke plek).
  Een pictogrammenset of lettertype van een derde partij, of losse tekeningen uit zo'n bibliotheek (een verzoek naar buiten of een dependency, en de stijl is van een ander).
- **Later:** zie _Een link naar ons e-mailadres krijgt een envelop vóór de tekst_; bij een link staat de envelop ook vóór de tekst.
- **Later:** zie _De pijl omhoog in een link staat vóór de tekst_ in `designsysteem/`; `Link` heeft daarnaast `icon="arrow-up"`.
