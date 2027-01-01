# De startpagina van het beheer toont tegels in de hoofdkolom en een kaart Te doen in de zijbalk

- **Datum:** 2 november 2026
- **Besluit:** de startpagina van het beheer (`/beheer`) heeft in de hoofdkolom een tegel (zie _De tegel is een kaart die één link is, in een lijst van tegels_) voor elk scherm van de rol, en in de zijbalk de kaart "Te doen", die alleen verschijnt als er iets wacht (#616).
  - **De tegels:** een moderator ziet Berichten, een beheerder ook Artikelen, Wedstrijden en Bezoek.
    Elke tegel heeft een beschrijving van een regel in gewone woorden.
  - **De kaart Te doen** heeft een regel per wat wacht, elk een link met het aantal erin: afwijkingen van Wikipedia die op een besluit wachten, naar de lijst "Aangepast" van het seizoen dat ze heeft (zoals bij de lijst van de wedstrijden), en wedstrijden van het lopende seizoen zonder uitslag (`countMatchesWithoutResult`, met dezelfde regel als de lijst: twee uur na de aftrap), naar de lijst die opent op die wedstrijden.
    Een volgend scherm voegt een regel toe door een item aan `todo` in `src/app/beheer/page.tsx` toe te voegen.
  - **Wacht er niets,** dan is er geen kaart en geen zijbalk.
    Een moderator heeft nu niets dat wacht, dus die ziet nooit een kaart.
  - **Op een telefoon** staat de kaart onder de tegels.
    `Page` zet de zijbalk in de volgorde van de bron na de hoofdkolom, en gebruikt bewust geen `order`, zodat de leesvolgorde en de volgorde van het toetsenbord gelijk blijven aan wat je ziet.
  - **Het kopje** zegt het adres en de rol: "Je bent ingelogd als jelle@voorbeeld.nl (beheerder)."
    De knop Uitloggen blijft onder de tegels.
- **Waarom:** wie inlogt, wil zien waar hij nodig is.
  Een lijst met koppelingen zegt dat niet, en een tegel laat zien wat er te vinden is.
  Wat wacht, hoort bij elkaar op één plek die je meteen ziet, en niet als een zin achter een koppeling.
  Een zijbalk die alleen er is als er iets wacht, laat de pagina leeg als er niets te doen is.
- **Nadeel:** op een telefoon moet je langs de tegels scrollen voor wat wacht; met vier tegels is dat kort.
  Een tegel Wedstrijden die niet meer naar `?tonen=aangepast` wijst, is een klik meer voor wie alleen de afwijkingen wil zien, maar de kaart heeft die link.
- **Alternatieven:** een doorverwijzing naar het vaakst gebruikte scherm (werkt niet voor twee rollen met andere schermen); alleen de lijst houden (blijft onduidelijk wat wacht); de kaart boven de tegels op een telefoon met `order` (breekt de leesvolgorde en vraagt een aanpassing aan `Page`); het aantal als label op de tegel (een tegel is één link, en een label zegt niet waar het naartoe gaat); een lege kaart "Niets te doen" (een kaart die niets zegt, naast de lege hoofdkolom).
- **Later:** zie _Uitloggen is de laatste knop van de balk van het beheer_ (2 november 2026): de knop Uitloggen staat niet meer onder de tegels maar in de balk van het beheer.
- **Later:** zie _De pagina's van het beheer gebruiken het raster, met de knoppen om op te slaan in de werkbalk_ (12 november 2026): de kaart Te doen is geen zijbalk (`aside`) meer maar een sectie in `main`, en staat op een telefoon vóór de tegels.
- **Later:** zie _Een kaart Aan de beurt boven de lijst, een lijst zonder filters, en de actie van de kaart als eerste regel op de startpagina_ (7 december 2026): de regels over afwijkingen, vastgehouden wijzigingen en verslagen die niet kloppen gaan naar de groep Te doen van de lijst (`#te-doen`), niet meer naar "Aangepast", "Wikipedia wacht" of "Alles".
  De regel "wedstrijden zonder uitslag" heet nu "wedstrijden waar nog iets ontbreekt" (#1991).
- **Later:** zie _De kaart Aan de beurt kiest één wedstrijd, en de startpagina toont dezelfde stap als eerste regel_ (7 december 2026): heeft de kaart Aan de beurt een stap, dan is die stap de eerste, vette regel van Te doen, en telt de regel "andere wedstrijden waar nog iets ontbreekt" de wedstrijd van die stap niet mee.
- **Later:** zie _De startpagina van het beheer toont per groep links, en Te doen in drie delen_ (23 december 2026): de tegels zijn links per groep, en de kaart Te doen staat er voor de eigenaar en de redacteuren altijd.
- **Later:** de verschillen uit het archief van de Fansite hebben een eigen regel; zie _De startpagina van Beheer telt verschillen uit het archief van de Fansite apart_ (#2868).
- **Later:** zie _De startpagina van Beheer is een dashboard met één lijst Te doen_ (1 januari 2027, #3062).
