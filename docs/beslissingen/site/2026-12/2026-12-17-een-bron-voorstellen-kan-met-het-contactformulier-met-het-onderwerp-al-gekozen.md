# Een bron voorstellen kan met het contactformulier, met het onderwerp al gekozen

- **Datum:** 17 december 2026
- **Besluit:** een bezoeker stelt een bron voor met het contactformulier, en niet met een eigen formulier (#100).
  De kaart "Mis je een bron?" op `/bronnen` linkt naar `/contact?onderwerp=bron`, en het mailadres staat niet meer in die kaart.
  `/contact` leest `?onderwerp=` en kiest dat onderwerp vooraf, alleen als de waarde in de lijst `subjects` staat.
  Een onbekende waarde, een lege waarde of een waarde die twee keer voorkomt, wordt zonder foutmelding genegeerd.
  De bezoeker kan het onderwerp wijzigen, en het formulier mailt en bewaart hetzelfde als altijd.
- **Waarom:** het formulier heeft al het onderwerp, het veld voor de link, de bescherming tegen spam en de toegankelijkheid.
  Wat een eigen formulier toevoegt, staat in de tekst van de kaart.
  Een link vanaf een kaart bespaart de bezoeker één keuze, en een onbekende waarde mag niets breken.
- **Alternatieven:** een eigen formulier met velden voor de feed en de reden (het doet het contactformulier dubbel); een aparte pagina `/bronnen/voorstellen`.
