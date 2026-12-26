# Doelpunten van Spelers is een themapagina met de opbouw van Wedstrijden

- **Datum:** 2 december 2026
- **Besluit:** `/spelers/doelpunten` gebruikt `ThemePage` en `ThemeChoices` van Wedstrijden, en de pagina's van de andere thema's van Spelers volgen die opbouw (#1886).
  - **De opbouw:** de kop als enige kop van niveau 1 met de keuzes ernaast, vier kerngetallen, een regel, een brede kolom en een smalle.
    Er is geen balk "Op deze pagina:" en er komt geen tweede opbouw naast `ThemePage`.
    `ThemeChoices` en `CompetitionSwitch` nemen elke lijst wedstrijden met een competitie en een uitslag, dus ook die met doelpunten per speler van alle seizoenen.
  - **De kaart Doelpuntenmakers:** één kaart voor Topscorers sinds 1990/91 en Doelpuntenmakers van een seizoen, met het anker `#doelpuntenmakers`.
    Bij een seizoen is het de kaart van Cijfers (`TopScorersCard`) en bij alle seizoenen de lijst met de jaren bij de club (`AllTimeScorersCard` met `asScorers`).
    Het anker `#topscorers-sinds-1990-91` en het oude anker `#topscorers` staan niet op deze pagina, en er is geen alias.
    Op `/spelers/cijfers/alle` blijft de kaart Topscorers sinds 1990/91 tot #1890 zoals ze was.
  - **De kerngetallen:** doelpunten van spelers (onze doelpunten, zonder de eigen doelpunten van de tegenstander), spelers die scoorden (geteld zoals de kaart Doelpuntenmakers telt), strafschoppen benut en eigen doelpunten van beide soorten.
    De naam van het laatste zegt hoeveel er voor ons waren (de tegenstander schoot in eigen doel) en hoeveel tegen ons (een speler van ons).
    Ze tellen de wedstrijden van de gekozen competitie, en bij alle seizoenen vanaf het eerste seizoen.
  - **Wedstrijden zonder bekende doelpuntenmakers:** de getallen tellen alleen de wedstrijden waarvan we de doelpunten kennen.
    Kennen we ze van een deel van de gespeelde wedstrijden, dan zegt een regel onder de kerngetallen "Op basis van 7 van de 34 wedstrijden."
    De regel is er alleen dan, en niet als we ze allemaal kennen.
  - **Doelpunten per land:** alleen bij alle seizoenen, want de kaart telt alle seizoenen.
    Een seizoen heeft de kaart niet, en dat is bekend: Doelpunten per land voor één seizoen staat onder _Wat er later kan komen_ in #1885.
  - **De zin over de opstellingen:** de zin `lineupSentence` hoort niet bij Doelpunten en komt op Speeltijd (#1888).
- **Waarom:** Doelpunten telt alleen doelpunten, en die hebben we van alle seizoenen.
  Het is dus de pagina die voor elk seizoen werkt, met dezelfde opbouw en dezelfde regels als de themapagina's van Wedstrijden.
  Eén opbouw voor beide scheelt onderhoud en houdt de pagina's gelijk voor wie ze met een toetsenbord of een schermlezer gebruikt.
- **Alternatieven:** een eigen opbouw voor Spelers; de kaart Topscorers sinds 1990/91 houden naast Doelpuntenmakers bij alle seizoenen; de regel "Op basis van" met de woorden van `BasedOn` ("Van 27 van de 34 wedstrijden kennen we de doelpunten niet.").
- **Later:** zie _De kaarten Assists, Betrokken bij doelpunten, Invallers die scoorden en Minuten per doelpunt staan op Doelpunten, in twee gelijke kolommen_ (21 december 2026): de kolommen zijn even breed, de kaarten en de kerngetallen zijn veranderd, en de zin over de opstellingen staat ook op Doelpunten.
- **Later:** zie _Elke pagina met vijf kaarten of meer heeft de balk "Op deze pagina:"_ (23 december 2026, #2489): de pagina heeft de balk "Op deze pagina:" als er vijf kaarten of meer staan.
- **Later:** zie _Een kerngetal dat niet alles telt, zegt van hoeveel het is_ (25 december 2026, #2610): de doelpunten van spelers kunnen "16 van de 104" zijn.
