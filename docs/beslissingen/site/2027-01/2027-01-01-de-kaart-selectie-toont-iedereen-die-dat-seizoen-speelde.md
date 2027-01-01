# De kaart Selectie toont iedereen die dat seizoen speelde

- **Datum:** 1 januari 2027
- **Besluit:** de kaart Selectie toont elke speler die voor bezoekers bij het seizoen staat, ook als we hem alleen uit de wedstrijdgegevens kennen en een andere bron het seizoen heeft (#3040, onderdeel van #3039).
  - **Overal hetzelfde:** In het kort, de mutaties, Selecties, het feit in Meer van en de zin over wie niet speelde tellen dezelfde spelers.
  - **Volledigheid:** de berekening telt alleen spelers die voor bezoekers bij het seizoen staan (`tookPart`), dus niet wie uit de selectie is en niet speelde.
    De opgeslagen kans verandert pas na een nieuwe berekening (`import:completeness`).
  - **De zin:** is de beste bron `doelpunten` of `redactie` en staan er spelers uit de wedstrijdgegevens in de lijst, dan noemt de zin die ook.
- **Waarom:** wie dat seizoen speelde, hoort in de selectie.
- **Alternatieven:** spelers uit de wedstrijdgegevens alleen tonen als ze de beste bron zijn; een seizoen als compleet markeren (toont ze ook, maar alleen als de controle op de doelpuntenmakers slaagt).
- Dit vervangt _De kaart Selectie toont de spelers uit de verslagen alleen als ze de beste bron zijn_ (9 november 2026) en de uitzondering in _Herkomst door de jaren en Leeftijd van de selectie tellen de selectie zoals Spelers die toont_ (5 december 2026).
