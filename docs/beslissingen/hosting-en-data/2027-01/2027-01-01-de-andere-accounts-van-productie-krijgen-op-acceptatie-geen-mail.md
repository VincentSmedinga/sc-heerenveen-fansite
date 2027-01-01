# De andere accounts van productie krijgen op acceptatie geen mail

- **Datum:** 1 januari 2027
- **Besluit:** de accounts van productie die acceptatie niet had, staan na een verversing met de keuzes voor de mails uit (#2543).
  Een account van acceptatie met een verzonnen adres, van een eerdere verversing, komt niet terug.
- **Waarom:** hun adres is `beheerder-<nummer>@example.invalid`.
  De importer zou er elke afwijking en elk twijfelgeval naartoe sturen, en elke mail komt terug in de brievenbus van de redactie.
- **Alternatieven:** de keuzes van productie houden (mail die niet aankomt); het account uitzetten (dan toont het beheer het als uitgezet, terwijl het op productie actief is).
