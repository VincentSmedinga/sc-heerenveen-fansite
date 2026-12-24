# De balk van Nieuws heeft Podcasts, Redactie en Zoeken, in die volgorde, altijd alle drie

- **Datum:** 6 november 2026
- **Besluit:** de balk onder Nieuws heeft Podcasts, Redactie en Zoeken, in die volgorde.
  Redactie staat er ook als er nog geen artikel is.
  Redactie is de huidige subpagina op `/redactie` en op elk artikel (`/redactie/<naam>`), en Nieuws is daar `aria-current="true"`, zoals op Podcasts.
  `/redactie` toont de gepubliceerde artikelen, de nieuwste eerst, met de titel, de dag en de inleiding, tien per pagina, met `Pagination` en `?pagina=` zoals het nieuwsarchief.
  Zonder artikel staat er "We hebben nog geen artikelen.", en een pagina na de laatste is "niet gevonden".
  De kaart "Van de redactie" op `/nieuws` heeft de link "Alle artikelen", en een artikel heeft de link "Alle artikelen van de redactie".
- **Waarom:** Podcasts is het grootste deel, en Zoeken doorzoekt alles en staat dus als laatste.
  Een balk die per aantal artikelen verandert, is meer om te testen dan de lege zin waard is.
  De inleiding mag op de lijst staan, want het is onze eigen tekst.
- **Alternatieven:** Zoeken eerst.
  Redactie pas tonen vanaf twee artikelen.
- **Later:** vult _Het hoofdmenu kiest het onderdeel en de subpagina uit het pad_ (31 oktober 2026) aan: op een artikel van de redactie is Nieuws niet meer `aria-current="page"`, maar `aria-current="true"`, en Redactie is de huidige subpagina.
  Dat verkleint ook het nadeel dat daar stond.
  Het vult _De homepage en het nieuws zijn twee pagina's, en het forum staat bovenaan de zijbalk van de homepage_ (1 november 2026) aan: de balk van Nieuws heeft ook Redactie.
- **Later:** (24 december 2026, #2546) in de balk heet Redactie nu "Van de redactie"; de kop van de pagina blijft Redactie.
