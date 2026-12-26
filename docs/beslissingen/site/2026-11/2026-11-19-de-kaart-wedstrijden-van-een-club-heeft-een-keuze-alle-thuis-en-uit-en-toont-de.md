# De kaart Wedstrijden van een club heeft een keuze Alle, Thuis en Uit en toont de wedstrijden die nog komen van ver naar dichtbij

- **Datum:** 19 november 2026
- **Besluit:** de kaart Wedstrijden op de pagina van een club (`/tegenstanders/<club>`) heeft onder de kop een keuze Alle, Thuis of Uit (#1427).
  - **De keuze is `SegmentedLinks` met de parameter `waar`** (`thuis` of `uit`, zonder parameter is het Alle), geen `VenueSwitch`.
    De lijst is gepagineerd met links, dus een keuze in de browser zou de wedstrijden van alle drie de keuzes in de pagina moeten zetten.
    Met links werkt de kaart ook zonder JavaScript, en kan een keuze gedeeld worden.
    Dit wijkt af van de kaart Laatste overwinning (#1415), die niet pagineert en de `SegmentedControl` houdt.
    De labels en de look zijn dezelfde: Alle, Thuis en Uit, klein.
  - **De keuze geldt voor de hele kaart:** de wedstrijden die nog komen, de gespeelde wedstrijden, de paginering, de rij Laatste wedstrijden (de laatste vijf van de keuze, weg bij minder dan vijf) en de legenda.
    De andere kaarten van de pagina, zoals het overzicht, tellen nog alle wedstrijden.
    Onder de keuze staat een regel, "Alleen de thuiswedstrijden" of "Alleen de uitwedstrijden", zodat een schermlezer weet wat de lijst toont.
  - **De keuze staat er alleen als de club in de gekozen competitie een thuiswedstrijd en een uitwedstrijd heeft**, gespeeld of nog te spelen (`hasBothVenues`), want anders doet ze niets.
    Een onbekende waarde, en een keuze die er niet is, tellen als Alle (`parseVenue`): zo'n adres geeft geen "niet gevonden".
  - **Het adres** is `clubQuery`: de competitie, dan `waar`, dan `pagina`.
    Een link naar een keuze houdt de competitie vast en gaat naar pagina 1.
    De link van de competitie houdt `waar` niet vast.
  - **De wedstrijden die nog komen** staan op de eerste pagina van ver naar dichtbij, direct boven de nieuwste gespeelde wedstrijd, zodat de data van boven naar onder van later naar eerder lopen.
    Alleen op deze kaart: `upcomingOf` en Programma houden de eerstvolgende bovenaan, en de kaart draait de lijst om.
  - **De metaregels van `Match` veranderen niet:** de dag van een wedstrijd die nog komt blijft in de onderste regel, en die van een gespeelde wedstrijd in de bovenste.
    Eén kaart die afwijkt, breekt de regel voor wedstrijdinformatie; wil de projecteigenaar de dag elders, dan is dat een wijziging van `Match` op alle kaarten.
- **Waarom:** een supporter wil alleen de thuiswedstrijden of de uitwedstrijden tegen een club zien, zoals de kaart Laatste overwinning dat laat zien.
  Een lijst die van later naar eerder loopt, leest van boven naar onder in één richting.
- **Alternatieven:** `VenueSwitch` hergebruiken en de paginering in de browser doen; alleen de lijst filteren en de rij en de legenda laten staan (de kaart zou dan dingen laten zien die niet bij de keuze horen); de volgorde van Programma houden; de dag op deze kaart anders zetten.
- **Later:** vult _De pagina van een club toont ook de wedstrijden die nog komen, bovenaan de kaart Wedstrijden_ (3 november 2026) aan met de keuze en de omgekeerde volgorde.
- **Later:** sinds 25 december 2026 heet de kaart "Laatste zege", met het anker `laatste-zege` (#2590).
