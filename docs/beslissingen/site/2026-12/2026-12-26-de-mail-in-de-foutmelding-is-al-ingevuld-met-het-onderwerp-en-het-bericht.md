# De mail in de foutmelding is al ingevuld met het onderwerp en het bericht

- **Datum:** 26 december 2026
- **Besluit:** de link in de melding opent een mail met het onderwerp van de mail van het formulier en het bericht van de bezoeker, met de link of de pagina erbij.
  Naam en e-mailadres staan er niet in, want die staan al in de eigen mail van de bezoeker.
  Is de link dan langer dan 2000 tekens, dan staat alleen het onderwerp erin.
  Het bericht blijft in het formulier staan.
- **Waarom:** de bezoeker heeft het al geschreven en hoeft het niet over te nemen.
  Windows geeft Outlook een link door als een adres van hoogstens 2083 tekens; 2000 blijft daaronder.
- **Gevolg:** de melding staat in de HTML van de server, dus dit werkt ook zonder JavaScript.
- **Alternatieven:** een lege mail; alleen het onderwerp; het bericht inkorten tot het past, maar dan verstuurt iemand zonder het te merken een half bericht.
