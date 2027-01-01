# Een wedstrijd heeft een plek voor een label, en een formulier heeft delen

- **Datum:** 1 januari 2027
- **Besluit:** `Match` heeft de prop `tag`, voor een label aan het eind van de regel met de competitie en de ronde.
  `Form.Group` houdt bij elkaar wat in een formulier bij één ding hoort, met de grote stap eronder (#3037).
- **Waarom:** de site gebruikt geen eigen HTML of CSS, dus het onderdeel moet de plek en de ruimte geven.
  `Contents` heeft geen eigen vak, en daardoor gaf het formulier tussen de wedstrijden en boven de knop geen wit.
- **Alternatieven:** het label los boven de wedstrijd laten staan; op elk onderdeel in het formulier een klasse voor de ruimte zetten; `Contents` een vak geven.
