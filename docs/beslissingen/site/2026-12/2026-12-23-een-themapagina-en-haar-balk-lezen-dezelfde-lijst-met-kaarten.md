# Een themapagina en haar balk lezen dezelfde lijst met kaarten

- **Datum:** 23 december 2026
- **Besluit:** een themapagina maakt één lijst van haar kaarten (`pageCards` in `apps/site/src/page-cards.tsx`), met het anker, de naam in de balk en de kaart (#2489).
  De pagina tekent die lijst en het slot `@shortcuts` maakt er de balk van.
  Beide lezen haar via `cache`, zodat de pagina de database niet twee keer leest.
  Een kaart die niets toont, wordt als functie aangeroepen, zodat haar eigen regel beslist of ze in de lijst staat.
  De kaarten met links en de kaart van de Eredivisie hebben een gewoon anker op hun kop, zonder link naar zichzelf, zoals op de pagina van een speler.
  Het werk gaat in delen: eerst de themapagina's van Wedstrijden en Spelers, daarna de homepage, `/spelers` en de pagina van een wedstrijd, en dan Fans en Beheer.
- **Waarom:** een tweede lijst naast de pagina loopt vroeg of laat achter.
  De hele wijziging past niet in één pull request dat nog te controleren is.
- **Alternatieven:** een eigen lijst met links per pagina, met een test die hem naast de pagina legt; de balk in de browser opbouwen uit de koppen (dan verspringt de pagina, en zonder JavaScript is er geen balk).
