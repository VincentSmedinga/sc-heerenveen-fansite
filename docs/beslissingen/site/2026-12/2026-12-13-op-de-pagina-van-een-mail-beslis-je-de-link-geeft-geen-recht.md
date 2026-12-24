# Op de pagina van een mail beslis je, de link geeft geen recht

- **Datum:** 13 december 2026
- **Besluit:** de links in de mail over twijfelgevallen openen `/beheer/berichten/mail/<nummer>` in het beheer (#2091).
  In de link staan alleen het nummer van de mail en eventueel de regel, geen token.
  - De pagina en elke actie vragen de rol eigenaar of redacteur, met `requireRole`.
  - Een link openen verandert niets, ook niet voor wie ingelogd is.
    Elke wijziging is een formulier met een server action.
  - Een actie verandert alleen berichten die volgens de database in die mail stonden, wat het formulier ook meestuurt.
  - Een beslissing geldt voor alle kopieën van een kop in die mail.
    Beslissingen over dezelfde mail gaan na elkaar, met de berichten vergrendeld.
  - "Alles" doet alleen de open regels van die mail, en de melding zegt hoeveel er zijn overgeslagen.
  - "Herstellen" draait een goedkeuring of "Niet plaatsen" terug.
    Een bericht dat om een andere reden is verborgen, toon je weer bij Berichten.
  - Wie eerst moet inloggen, komt op de pagina van de mail, niet altijd bij de regel: alleen het nummer van de mail gaat mee.
- **Waarom:** een mail wordt doorgestuurd en door scanners geopend.
  Een link mag daarom niets kunnen, en beslissen vraagt een account.
  De pagina staat bij Berichten, waar dezelfde knoppen al zijn.
- **Alternatieven:** een ondertekende link die zonder inloggen beslist (wie de mail heeft, kan dan publiceren); een filter in de lijst van Berichten in plaats van een eigen pagina (de lijst verandert dan van betekenis per mail).
- **Later:** "Herstellen" brengt een verhaal dat in Berichten is verborgen niet terug, ook niet na "Niet plaatsen"; zie _Een verborgen verhaal komt niet terug via de pagina van een mail_ (16 december 2026).
