# Het formulier voor een artikel stuurt een fout in een toestand terug, en niet via het adres

- **Datum:** 25 oktober 2026
- **Besluit:** het formulier van `/beheer/artikelen` is een client-component met `useActionState`, zoals het contactformulier (zie _Bij een fout gaat de focus naar het blok met fouten_).
  Een serveractie die een veld fout vindt, geeft de fouten en de ingevulde waarden terug.
  Het formulier toont ze in een `ErrorSummary` en bij het veld, en met JavaScript krijgt het blok de focus.
  Zonder JavaScript laadt de pagina opnieuw met dezelfde fouten en waarden.
  Een geslaagde actie stuurt door naar het formulier van het artikel, met `?gedaan=` en een melding uit de toestand van de database: die zegt alleen iets over wat waar is, net als `?verborgen=` bij de berichten.
  "Opgeslagen" en "Concept gemaakt" gelden vijf minuten, naar de tijd van het artikel zelf.
- **Waarom:** het verbergen van een bericht zet de fout in het adres, maar een tekst van 20.000 tekens past er niet in, en een beheerder mag niets kwijtraken wat hij schreef.
  Met de waarden in de toestand blijft alles staan.
- **Alternatieven:** de fout en de tekst in het adres of in een cookie (te groot, en de site zet maar één cookie, dat van de sessie); de tekst in `localStorage` bewaren (alleen met JavaScript, en een uitzondering op "geen opslag").
- **Hoe:** "Opslaan" is de eerste knop van het formulier, dus Enter bewaart en publiceert niet.
  Een knop met `pending` is uitgeschakeld, zodat een dubbele klik geen tweede verzoek geeft.
  Met JavaScript volgt het adres de titel tot de schrijver er zelf in typt; zonder JavaScript maakt de server hetzelfde voorstel (`suggestSlug`) van een leeg adres.
- **Later:** zie _Artikelen schrijven vraagt JavaScript, lezen niet_ (27 oktober 2026): het formulier werkt niet meer zonder JavaScript, want de editor draait in de browser.
  De rest blijft: de fouten en de waarden komen terug in de toestand, en met de ingevulde tekst als JSON in het verborgen veld van de editor.
