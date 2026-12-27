# Een rij van `TopScorersTable` opent met een pijl en toont de wedstrijden van de speler

- **Datum:** 12 december 2026
- **Besluit:** een rij met één speler die `matches` heeft, krijgt een pijl aan het einde.
  De pijl opent een rij eronder met de wedstrijden waarin de speler scoorde: de dag, de korte wedstrijdregel (`ShortMatch`) en de minuten.
  - **Een eigen eigenschap van de rij:** de rij is geen `Disclosure` in een cel, want een `<details>` kan geen tabelrij zijn.
    De pijl is een knop met `aria-expanded` en `aria-controls`, die een verborgen rij onder de rij toont.
  - **Pijl, geen punthaak:** dezelfde pijl als bij `Disclosure` (`arrow-down`, een halve slag gedraaid als de rij open is).
    Aan het einde van een rij, zonder koppen die kunnen sorteren, is hij niet te verwarren met een sorteerpijl.
  - **Zwak:** op een apparaat dat kan zweven staat de pijl op 60 procent, wat nog 3:1 haalt (WCAG 1.4.11).
    Gemeten in Chromium op 13 december 2026 (#2035): 3,34:1 in licht en 3,74:1 in donker.
    Hij is vol bij de aanwijzer op de rij, bij toetsenbordfocus en als de rij open is.
    Een apparaat zonder zweven toont hem altijd vol.
  - **Alleen een rij met één speler:** bij spelers met dezelfde plaats in één rij zou niet duidelijk zijn van wie de wedstrijden zijn.
    Zo'n rij en een rij zonder wedstrijden hebben een lege cel op die plaats, zodat de kolommen onder elkaar blijven.
    Met `showYears` of `showGoalsPerMatch` heeft elke speler een eigen rij, dus dan krijgt ook een speler die een plaats deelt een pijl (aangevuld 13 december 2026, #2035).
  - **Naam van de pijl:** alleen een `aria-label`, geen `title` met dezelfde tekst (#2035).
  - **De kolom van de plaats heeft één breedte** (3 rem) in een tabel met zulke rijen, zodat het getinte blok begint waar de naam begint en de dagen onder de namen staan.
    In een smalle plek (minder dan 26 rem) is er geen ruimte om in te springen en neemt het blok de hele breedte.
  - **Zonder script geen pijl:** de knop komt pas op de client, de rij van de wedstrijden blijft verborgen en de tabel is gewoon de tabel van voorheen.
    `ShowAll` toont zonder script wel alles, maar hier zou de tabel met alle wedstrijden van alle spelers erg lang worden.
    De pagina van de speler heeft de wedstrijden ook (aangevuld 13 december 2026, #2035).
- **Waarom:** wie de doelpuntenmakers bekijkt, wil vaak weten in welke wedstrijden iemand scoorde, zonder naar zijn pagina te gaan.
  Een uitklapbare rij laat de lijst compact en houdt de wedstrijden op een tik afstand.
- **Alternatieven:** een `Disclosure` in de naamcel (de pijl zit dan niet aan het einde van de rij en de tabel breekt); altijd een volle pijl (drukker bij twintig rijen); een link naar de pagina van de speler als enige weg (een extra pagina voor iets kleins); alle rijen standaard open (te lang).
- **Later:** zie _De wedstrijden onder een doelpuntenmaker zijn een lijst met lijnen, geen tabel_ (13 december 2026, #2087): onder de pijl staat een lijst met per wedstrijd de datum en de doelpunten op een tweede regel, en de datum staat niet meer onder de namen.
  De pijl, de rij en het getinte blok blijven zoals hier.
- **Later:** zie _Het blok onder een doelpuntenmaker begint ook op een telefoon bij de naam_ (13 december 2026, #2087): het blok neemt niet meer onder 26 rem de hele breedte, maar pas onder 14 rem.
- **Later:** op papier staan de pijl en haar kolom er niet (14 december 2026, #2111).
  Een geopende rij staat er wel; zie _Op papier staan geen knoppen of menu's, en wat je koos, staat er als tekst_.
- **Later:** onder de wedstrijden staat sinds 24 december 2026 ook een link naar de pagina met al zijn doelpunten (#2525); zie _Elke soort lijst van een speler heeft een eigen pagina_.
- **Later:** die link vervalt weer (27 december 2026, #2722); zie _De link "Alle doelpunten van …" onder de wedstrijden vervalt_ in `site/`.
  In een zachte kaart is het vlak wit; zie _In een zachte kaart is het opengeklapte vlak de kleur van een witte kaart_.
