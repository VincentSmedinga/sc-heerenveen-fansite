# Alle verhalen bij een wedstrijd staan in twee kolommen

- **Datum:** 20 december 2026
- **Besluit:** de pagina met alle verhalen (#2232) gebruikt de hele breedte, met de kaarten in twee even brede kolommen (`CardColumns`).
  Is er weinig plaats, zoals op een telefoon, dan staan ze onder elkaar.
  De volgorde in de code blijft de nieuwste eerst.
- **Waarom:** in één smalle kolom blijft op een breed scherm de helft van de pagina leeg.
  `CardColumns` gebruikt al grid lanes waar de browser dat kan.
- **Alternatieven:** één smalle kolom, zoals in het issue stond.
- **Later:** de pagina met alle verhalen bij een speler (#2233) is hetzelfde.
