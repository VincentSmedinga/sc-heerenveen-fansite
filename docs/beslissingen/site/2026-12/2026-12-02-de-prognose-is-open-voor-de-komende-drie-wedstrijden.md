# De Prognose is open voor de komende drie wedstrijden

- **Datum:** 2 december 2026
- **Besluit:** een supporter kan de eerste drie wedstrijden voorspellen die nog niet begonnen zijn, elk tot zijn eigen aftrap (#1907).
  - **De drie:** `upcoming` van `predictionMatches` (`packages/db/src/prediction-matches.ts`), hoogstens `upcomingCount` (3), op volgorde van aftrap; de eerste is `next`.
    Welke wedstrijden meetellen, is de regel van 21 november 2026: alle competities, geen afgelaste wedstrijd en geen uitgestelde zonder nieuwe datum.
    Begint een van de drie of wordt hij afgelast, dan schuift de vierde erin.
    Een wedstrijd zonder bekende aftrap telt mee als een van de drie, met zijn formulier dicht.
  - **Open:** `openFormMatch` en `isFormOpen` in `apps/site/src/fans/prediction.ts` zeggen of het formulier van een wedstrijd openstaat: hij staat in `upcoming` en zijn aftrap is bekend en nog niet geweest.
    De serveractie, de schrijfopdracht en de kaart Prognose op de wedstrijdpagina vragen het daar.
    De schrijfopdracht controleert de aftrap van die wedstrijd nog eens met de klok van de database.
  - **De pagina:** boven staat de wedstrijd die begon, "Gesloten", zoals tot nu.
    Daaronder heeft elke wedstrijd van `upcoming` een kaart: de eerste heet "Volgende wedstrijd" met het formulier in de kaart, de andere heten "Daarna: <tegenstander>" met het formulier achter de knop "Voorspellen".
  - **De link op de wedstrijdpagina:** "Voorspel ook" en "Voorspel als eerste" gaan naar de kaart van die wedstrijd, `/fans/prognose#wedstrijd-<nummer>`.
  - **Wat gelijk blijft:** de kaart op de voorpagina en de link op Wedstrijden wijzen naar de eerstvolgende wedstrijd (`loadOpenGames`), en de herinnering per e-mail gaat tot #1908 alleen voor de eerstvolgende uit.
- **Waarom:** een week met een bekerwedstrijd en een competitiewedstrijd vraagt twee voorspellingen, en een fan hoeft niet terug te komen als de vorige begint.
  Drie is klein genoeg voor één pagina en voor een herinnering per wedstrijd.
- **Alternatieven:** één wedstrijd, zoals tot nu en zoals de Fansite van 1997 tot 2006; alle wedstrijden met een bekende aftrap (in de kopie van acceptatie van 25 november 2026 negen, een lijst die met het rooster groeit); de wedstrijden van de komende veertien dagen (één tot vier, afhankelijk van het rooster).

- **Datum:** 3 december 2026
- **Besluit:** de kaart van een wedstrijd heeft het anker `wedstrijd-<nummer>`, in plaats van `volgende-wedstrijd` en `daarna`, zonder de oude ankers als alias.
  Een kaart zonder wedstrijd heeft het id `geen-wedstrijd`.
- **Waarom:** een anker per plek op de pagina wijst naar een andere wedstrijd zodra er een begint; een anker per wedstrijd blijft kloppen, ook in een link van de wedstrijdpagina.
  Geen link in de site wees naar de oude ankers.
- **Alternatieven:** de ankers `volgende-wedstrijd`, `daarna` en `daarna-2` (een link wijst na een aftrap naar een andere wedstrijd).

- **Datum:** 3 december 2026
- **Besluit:** de koppen en de knoppen die vaker op de pagina staan, noemen voor een schermlezer hun wedstrijd, met tekst die je niet ziet (`hf-visually-hidden`).
  De kop "Volgende wedstrijd" wordt "Volgende wedstrijd: Proefstad SV", ook op de gesloten kaart, en de knoppen "Voorspellen", "Voorspelling opslaan" en "Wijziging opslaan" krijgen ", <tegenstander>" erachter.
  De kop "Daarna: <tegenstander>" noemt de wedstrijd al zichtbaar.
  Na een opgeslagen voorspelling gaat de focus naar de bevestiging van die kaart; na een fout, zoals tot nu, naar de lijst met fouten van dat formulier.
- **Waarom:** met een gesloten kaart erboven staan er twee koppen "Volgende wedstrijd", en drie knoppen met dezelfde naam zeggen een schermlezer niet bij welke wedstrijd ze horen.
  Wat je ziet, blijft zoals het ontwerp het heeft.
  De legenda en de velden in een kaart hoeven dat niet: de kaart is een regio die naar zijn wedstrijd heet.
- **Alternatieven:** de tegenstander zichtbaar in elke kop (wijkt af van het ontwerp); `aria-label` op de knoppen (een vertaaltool en de zichtbare tekst lopen dan uit elkaar).

- **Datum:** 3 december 2026
- **Besluit:** het formulier om in te loggen (`LogInFields` en `PageLogIn`) krijgt een `idPrefix`, zodat een pagina er meer dan één kan hebben.
  De Prognose geeft elk formulier de ids van zijn kaart, zoals `wedstrijd-12-e-mail`; de andere pagina's houden `e-mail`, `fouten` en `mislukt`.
- **Waarom:** een bezoeker ziet op de Prognose een weg in bij elke open wedstrijd, en met dezelfde ids zou elk label naar het eerste veld wijzen.
- **Alternatieven:** alleen de eerste kaart een weg in geven (het issue vraagt hem bij elke kaart); `useId` van React (ids zonder betekenis in de links van de lijst met fouten).
- **Later:** zie _De Prognose toont drie volle kaarten, en je voorspellingen staan op een eigen pagina_ (21 december 2026, #2272): de drie wedstrijden zijn drie volle kaarten zonder uitklapper, de kaarten na de eerste heten "Voorspel ook de wedstrijd daarna", en een bezoeker ziet alleen de eerste.
- **Later:** de onderdelen van Fans heten nu Foarsizzing (was Prognose), Útblinker (was Uitblinker), Fankwis (was Fantest) en Fan ’e tribune (was Van de tribune); zie _De onderdelen van Fans hebben Friese namen: Foarsizzing, Útblinker, Fjouwer, Fankwis en Fan ’e tribune_ en _De adressen van de onderdelen van Fans volgen hun Friese namen_.
