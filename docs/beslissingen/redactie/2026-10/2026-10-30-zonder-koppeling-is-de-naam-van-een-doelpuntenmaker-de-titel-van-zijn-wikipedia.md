# Zonder koppeling is de naam van een doelpuntenmaker de titel van zijn Wikipedia-pagina

- **Datum:** 30 oktober 2026
- **Besluit:** een doelpunt zonder speler in `players` toont de titel van de Wikipedia-pagina van de speler, zonder toevoeging tussen haakjes, als zijn volledige naam.
  Zonder pagina blijft de korte naam van de wedstrijdpagina.
- **Waarom:** eerdere seizoenen hebben geen selectie en dus geen koppeling, maar de wedstrijdpagina linkt de speler wel.
  De titel van die pagina is de volledige naam, zonder dat we iets hoeven te raden.
- **Hoe:** `listSeasonMatches` geeft de titel mee als `playerPage`, uit dezelfde vraag.
  `pageTitleName` haalt de toevoeging weg ("Pim Verbeek (voetballer, 1999)" wordt "Pim Verbeek").
  `splitPageName` splitst de naam met de korte naam als zoekterm, na de beginletters die de wedstrijdpagina erbij kan zetten ("D. Rots").
  Past de korte naam niet achter de titel, dan staat de hele naam in het gewone gewicht.
  `topScorersOf` telt een doelpunt zonder speler op de titel van de pagina, dus twee spelers met dezelfde achternaam blijven twee rijen.
  Heeft een gekoppeld doelpunt dezelfde pagina, dan telt het doelpunt zonder speler voor die speler en toont het zijn naam uit `players`.
  De uitslagen houden de naam van de wedstrijdpagina.
- **Alternatieven:** de korte naam houden (geen voornaam, zoals voorheen).
  De selectie van elk seizoen importeren (kan niet als de pagina op Wikipedia ontbreekt).
- **Later:** sinds 5 november 2026 toont de site de naam die de import van de persoon bewaarde en raadt hij niets meer: `pageTitleName` en `splitPageName` zijn weg, en een doelpunt zonder persoon toont de naam van de wedstrijdpagina als achternaam; zie _De site telt per persoon en toont de bewaarde naam, en raadt niets_ in `site/`.
