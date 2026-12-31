# Keuzes bij het bouwen van de stap `jubileumboek`

- **Datum:** 4 december 2026
- **Besluit:** bij het bouwen van de stap zijn deze keuzes gemaakt.
  - **Verlenging en strafschoppen.**
    De uitslag in het bestand heeft naast `for` en `against` ook `extraTime` en `penalties`, alleen voor de beker.
    Zo past een bekerwedstrijd met verlenging in het bestand.
  - **Rondes.**
    Een competitie met 34 wedstrijden in het bestand krijgt `Speelronde 1` en verder.
    Een competitie met minder wedstrijden krijgt `Wedstrijd 1` en verder, zoals het archief, want een speelronde zou dan niet kloppen.
  - **Een koppeling die niet past, laat de stap falen.**
    Passen twee rijen op dezelfde wedstrijd, of heeft een ronde al een rij die het boek niet kent, dan schrijft de stap niets.
  - **De stappen van het archief laten de wedstrijd weg vóór ze rekenen.**
    `matches`, `doelpunten` en `opstellingen` krijgen de wedstrijden van het archief zonder die van het boek, met één regel in het logboek.
    De andere stappen van het archief lezen geen wedstrijden, of alleen rijen met de bron `oude-fansite`.
  - **Het controleverslag laat ze ook weg.**
    `import:old-site --report` telt een wedstrijd van het boek niet mee in _Per seizoen_ en noemt haar niet bij de wedstrijden die niet in de database staan.
    Eén regel onder de tabel zegt hoeveel wedstrijden van welke seizoenen het daarom overslaat.
    Een seizoen dat het boek helemaal heeft, staat niet meer in de tabel: een rij met 0 in de kolom Database leest als ontbrekende gegevens.
    De projecteigenaar keurde dit goed op 4 december 2026.
  - **Een competitie die het boek maar deels heeft, laat de stappen stoppen.**
    Het archief nummert de rondes door de wedstrijden van een competitie in een seizoen te tellen.
    Zonder een deel ervan krijgt de rest andere rondes dan in de database, en dan werkt een stap de verkeerde rij bij.
    Heeft het boek maar een deel van zo'n competitie, dan stoppen de stappen `matches`, `doelpunten` en `opstellingen` en het controleverslag met een melding.
  - **Een kaart van een speler die niet speelde** laat de stap weg, en de wedstrijdgegevens blijven `bezig`.
  - **De dekking.**
    De kolom met oude wedstrijden in `import:status` telt de wedstrijden van het boek mee.
  - **De bronvermelding.**
    Zolang het boek geen eigen bronvermelding heeft, telt een wedstrijd van het boek op de site als een wedstrijd van het archief, en onder de wedstrijdgegevens staat geen regel "Bron: …".
- **Waarom:** elke keuze houdt de stap klein en voorspelbaar, en een fout in een bestand valt op in het logboek in plaats van op de site.
- **Alternatieven:** de ronde altijd `Speelronde n` (klopt niet bij een seizoen met wedstrijden die ontbreken).
  Bij twee passende rijen de eerste nemen (raadt).
  De stappen van het archief zelf laten zoeken naar wedstrijden van het boek (de regel op drie plekken in plaats van één).
  In het controleverslag een eigen kolom voor de wedstrijden van het boek (een kolom die alleen bij twee seizoenen iets zegt).
  Bij een competitie die het boek deels heeft de rondes van de rest uit de database halen (meer code voor een bestand dat niet af is).
- **Later:** zie _Een wedstrijd houdt haar ronde, en een bestand dat een wedstrijd mist wordt geweigerd_ en _Het jubileumboek kan voor elke competitie een wedstrijd geven_ (30 december 2026).
  Verlenging en strafschoppen kunnen in elke competitie behalve de Eredivisie en de Eerste divisie.
  Een ronde die al bezet is, is geen reden meer om een competitie te weigeren: een bestaande wedstrijd houdt haar ronde.
- **Later:** sinds 30 december 2026 draait de stap vóór `selecties`.
  `cijfers`, `trainercijfers`, `voorspellingen` en `reports` vinden daarom ook de wedstrijden van het boek, en `uitslagenlijst` laat ze weg.
