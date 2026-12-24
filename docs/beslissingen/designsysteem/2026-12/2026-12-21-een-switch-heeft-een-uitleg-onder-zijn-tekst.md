# Een Switch heeft een uitleg onder zijn tekst

- **Datum:** 21 december 2026
- **Besluit:** `Switch` heeft de prop `description`: een korte regel onder de tekst van de schakelaar, op de plek van de tekst en niet onder het hokje.
  De regel staat buiten het label, dus een klik erop doet niets en hij hoort niet bij de naam, en `aria-describedby` van de schakelaar wijst ernaar.
  Een pagina die zelf al een `aria-describedby` meegeeft, houdt die ernaast.
- **Waarom:** de uitleg hoort bij één schakelaar, en moet zeggen wat aanvinken doet.
  Een losse `Text` onder de schakelaar met de hand verbinden doet elke pagina opnieuw, en de inspringing hangt af van de maat van het hokje.
- **Alternatieven:** de uitleg binnen het label (dan hoort hij bij de naam en leest een schermlezer hem mee als naam); de inspringing met een getal in rem (de afstand volgt dan niet als het hokje verandert).
