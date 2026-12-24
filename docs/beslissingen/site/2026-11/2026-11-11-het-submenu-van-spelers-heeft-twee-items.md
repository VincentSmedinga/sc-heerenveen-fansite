# Het submenu van Spelers heeft twee items

- **Datum:** 11 november 2026
- **Besluit:** onder het hoofdmenu van Spelers staat een submenu met "Overzicht" (`/spelers/overzicht`, ook `/spelers/overzicht/land`) en "Zoeken" (`/spelers/zoeken`) (#1141).
  Op `/spelers` en op de pagina van een seizoen is geen van beide de huidige pagina.
  - **Hetzelfde onderdeel als Nieuws en Wedstrijden:** de items staan als `subitems` van Spelers in `SiteNavigation`, en `currentOf` wijst de huidige pagina aan.
    Een slot `@subnav` is niet nodig, omdat de links vast zijn: het slot bestaat voor de keuze van competitie in het adres van Wedstrijden.
  - **De titelrij:** de links "Alle spelers" en "Zoek een speler" zijn uit de titelrij van `/spelers` weg.
- **Waarom:** het hoofdmenu is al de weg naar `/spelers`, en twee links in de titelrij waren de enige plek waar je de andere pagina's vond.
- **Alternatieven:** een eerste item "Seizoen" of "Selectie"; een slot `@subnav` voor Spelers, met dezelfde vaste links.
- **Later:** zie _De cijfers van de spelers staan op `/spelers/cijfers`, en `/spelers` toont alleen de selectie_ (14 november 2026): het submenu heeft drie items, Cijfers, Overzicht en Zoeken.
- **Later:** zie _De balk van Spelers houdt het seizoen en de keuze vast waar de volgende pagina ze heeft_ (2 december 2026, #1885, #1890): de balk van Spelers heeft vijf links: Doelpunten, Speeltijd, Historie, Overzicht en Zoeken.
