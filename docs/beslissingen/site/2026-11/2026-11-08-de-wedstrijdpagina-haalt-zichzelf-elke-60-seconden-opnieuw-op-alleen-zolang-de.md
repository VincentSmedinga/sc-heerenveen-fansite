# De wedstrijdpagina haalt zichzelf elke 60 seconden opnieuw op, alleen zolang de wedstrijd live is en het tabblad zichtbaar is

- **Datum:** 8 november 2026
- **Besluit:** het onderdeel `LiveRefresh` vraagt de pagina elke 60 seconden opnieuw aan onze eigen server, zolang `phaseOf` zegt dat de wedstrijd live is, uiterlijk vier uur na de aftrap.
  Het is één verzoek per bezoeker per minuut, zonder cookies, zonder opslag in de browser en zonder identifier, met `Accept: */*`, zodat het niet als paginaweergave telt (`visitOf`).
  Is het tabblad verborgen, dan wacht het verversen en komt er één zodra het tabblad weer zichtbaar is.
  De delen van de pagina die veranderen (`Contents` met `data-live-region`) worden vervangen als hun inhoud anders is; de rest, de focus en de plaats op de pagina blijven staan.
  Het antwoord is de pagina zelf, dus niet groter dan de pagina.
  Een verdere maatregel voor de belasting is niet nodig; komt die er toch, dan in een eigen issue.
- **Waarom:** elke bezoeker belast de gedeelde hosting, die het forum ook draait, en 60 seconden is genoeg voor een doelpunt.
  In `hosting-en-data/` staan "live-updates om de paar seconden" als reden om naar een VPS te gaan; elke minuut valt daarbuiten.
  We halen de pagina zelf op en gebruiken niet `router.refresh`: als dat verzoek mislukt, laadt Next.js de pagina opnieuw, en zonder verbinding is dat een foutpagina van de browser midden in de wedstrijd.
- **Alternatieven:** alleen een knop "Ververs nu" (geen extra belasting, maar de bezoeker moet tikken); elke 20 seconden (ruim drie keer zoveel verzoeken); `router.refresh` (zie hierboven).
- **Later:** zie _Opstelling en Verloop staan even breed naast elkaar, zonder smalle kolom_ (30 november 2026): de cel van Opstelling en de cel van Verloop zijn nu zelf delen met `data-live-region`.
  Alleen de kaart met de uitslag staat nog in `Contents`.
- **Later:** zie _Na het einde krijgt een open pagina nog een keer de delen die tijdens de wedstrijd verversen_ (30 november 2026): elke pagina van een verslag markeert de delen, ook als de wedstrijd niet live is.
  Alleen een wedstrijd die live is, ververst zichzelf, zoals hierboven.
