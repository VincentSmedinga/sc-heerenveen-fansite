# De Honeypot verbergt het veld met `inert` en uit beeld, niet met `display: none`

- **Datum:** 23 oktober 2026
- **Besluit:** de `Honeypot` is een tekstveld in een `div` met `hf-visually-hidden`, `inert` en `aria-hidden`.
  Het veld heeft `tabIndex={-1}` en `autoComplete="off"`.
  De site weigert een formulier waarin het veld niet leeg is.
- **Waarom:** het veld mag niet zichtbaar zijn, niet bereikbaar met Tab en niet voorgelezen worden.
  Robots herkennen `display: none` en slaan zo'n veld over, en dan vangt de val niets.
  Een veld dat uit beeld staat, vullen ze wel in.
  `inert` laat het veld buiten het toetsenbord en de toegankelijkheidsboom, en een browser of wachtwoordmanager vult het niet in, dus er komen geen mensen mee in de val.
  `aria-hidden` en `tabIndex={-1}` vangen een browser op die `inert` niet kent.
- **Alternatieven:** het veld met `display: none` of het attribuut `hidden` verbergen.
  Dat is makkelijker, en een schermlezer leest het ook niet voor, maar robots herkennen het.
