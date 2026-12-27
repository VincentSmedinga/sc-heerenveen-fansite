# De import van een seizoen vraagt elke pagina één keer op

- **Datum:** 27 december 2026
- **Besluit:** `import:season` en `import:seasons` bewaren tijdens één seizoen elke pagina die binnenkwam, en geven haar opnieuw uit het geheugen (#2754).
  Een mislukte aanvraag bewaren we niet.
- **Waarom:** bij 2008/09 en 2009/10 lazen de wedstrijden en de kaarten allebei de pagina van het seizoen van de club.
- **Alternatieven:** de tekst van de pagina doorgeven van de ene stap aan de andere (dan moet elke stap dat weten); de pagina's over alle seizoenen bewaren (meer geheugen, en geen pagina komt in twee seizoenen dubbel).
