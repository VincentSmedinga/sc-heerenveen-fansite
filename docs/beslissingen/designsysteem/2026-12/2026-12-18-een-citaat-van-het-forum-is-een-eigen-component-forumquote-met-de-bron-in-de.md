# Een citaat van het forum is een eigen component, `ForumQuote`, met de bron in de `footer`

- **Datum:** 18 december 2026
- **Besluit:** `ForumQuote` is een `blockquote` met het adres van het bericht in `cite`.
  De tekst staat tussen enkele aanhalingstekens (‘…’, zoals het issue zegt), en onder de tekst staat in de `footer` de schermnaam als gewone tekst met de link "Naar het bericht".
  Die link heet "Naar het bericht van <schermnaam>" (#2188).
  De tekst is tekst: de component zet geen markup en geen link uit de tekst om.
  Het component laadt niets van het forum.
  Een regeleinde dat de redacteur invoerde, blijft een regeleinde (`white-space: pre-line`), zoals het scherm in Beheer het toont.
  Een lang woord in de tekst of in de schermnaam breekt af.
- **Waarom:** de browser zet een `blockquote` alleen op zijn plek, en een citaat zonder bron mag niet op de site (principe 4).
  De bron hoort bij het citaat, dus de bron zit in het component en geen bezoeker of pagina kan haar vergeten.
- **Alternatieven:** een algemeen `Quote` zonder vaste bron (de pagina zou de bron kunnen vergeten); de schermnaam als link naar het profiel (zie _Bij een citaat staat de schermnaam als gewone tekst, met een link naar het bericht_ in `site/`).
