# De nieuwskaart begint met tien koppen

- **Datum:** 25 oktober 2026
- **Besluit:** de nieuwskaart op de homepage begint met tien koppen en laadt er steeds vijf bij.
  De kaarten met discussies en podcasts blijven op vijf.
  Het nieuws heeft zo twee eigen waarden naast `itemsPerCard`, alle drie in `apps/site/src/items-per-card.ts`: `firstHeadlines` (10) en `moreHeadlines` (5).
  Het aantal in het adres (`?nieuws=`) is een geheel getal vanaf 10, in stappen van 5, en nooit meer dan 100; een ander getal, ook 5, geeft de eerste tien.
  Zijn er tien koppen of minder, dan is er geen knop.
- **Waarom:** het nieuws is de hoofdkaart van de pagina.
  Met tien koppen ziet een bezoeker meer zonder te klikken, terwijl de kaarten naast het nieuws kort blijven.
- **Alternatieven:** alle kaarten op vijf, zoals _Elke kaart op de homepage toont vijf items, uit één gedeelde waarde_ besloot; alle kaarten op tien, wat de kaarten met discussies en podcasts langer maakt dan nodig.
- **Later:** de nieuwskaart heeft tien koppen en geen knop meer, en `moreHeadlines` en `?nieuws=` zijn weg; zie _De homepage heeft geen knop "Laad 5 meer" meer, maar de link "Alle koppen"_.
- **Later:** zie _De homepage en het nieuws zijn twee pagina's, en het forum staat bovenaan de zijbalk van de homepage_ (1 november 2026): het nieuws op de homepage blijft tien koppen, en de lijst op `/nieuws` 50 per pagina; de toegestane maten zijn 5, 10, 20 en 50 (`listSizes`).
