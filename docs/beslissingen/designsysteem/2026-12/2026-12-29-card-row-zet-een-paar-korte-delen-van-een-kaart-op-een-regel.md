# `Card.Row` zet een paar korte delen van een kaart op één regel

- **Datum:** 29 december 2026
- **Besluit:** `Card` krijgt `Card.Row`: een paar korte delen op één regel als daar ruimte voor is, en anders onder elkaar (#2892).
  Fan ’e tribune zet er de link om zelf te schrijven en de regel over weghalen in.
- **Waarom:** het issue vraagt die twee op één regel, en de site gebruikt alleen onderdelen van het designsysteem.
- **Alternatieven:** een `div` met een eigen klasse in de site (ESLint verbiedt HTML-elementen daar); een hulpklasse in het designsysteem, die de site ook op een `div` moet zetten; `Card.Strip`, dat voor een knop om verder te gaan is.
