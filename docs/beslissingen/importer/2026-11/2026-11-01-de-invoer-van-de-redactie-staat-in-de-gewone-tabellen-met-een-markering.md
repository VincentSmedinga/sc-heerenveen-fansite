# De invoer van de redactie staat in de gewone tabellen, met een markering

- **Datum:** 1 november 2026
- **Besluit:** een beheerder vult een wedstrijd in of verbetert hem op `/beheer/wedstrijden` (#272).
  De invoer komt in `matches` en `match_goals`, waar elke pagina, de stand per club, de series en de spelerspagina's haar al lezen.
  De tabel `match_edits` markeert per wedstrijd welke onderdelen van de redactie zijn: de aftrap (`match_date`, `kickoff_at`, `date_text`), de uitslag met de status (de score, de verlenging, de stand na 90 minuten en de strafschoppen) en de doelpunten.
  Ze bewaart ook wie het laatst invulde, wanneer en waarom, en de wedstrijd en de doelpunten zoals ze waren vóór de eerste invoer (`before_match` en `before_goals`, als JSON).
  Een rij verdwijnt als geen onderdeel meer een markering heeft.
- **Waarom:** elke pagina, statistiek en spelerslijst leest die tabellen al.
  Een tweede laag naast de gelezen waarde moet op elke plek worden bijgehouden, en een plek die het vergeet toont stilzwijgend de verkeerde waarde.
- **Keuzes bij het bouwen** (1 november 2026):
  - De uitslag en de doelpunten tellen apart, want Wikipedia zet meestal eerst de uitslag en pas later de doelpuntenmakers.
    De aftrap is een derde onderdeel, zodat een aangepaste tijd niet vastzit aan een uitslag.
  - De invoer zet `result_set_at` op het moment van de invoer, en een uitslag die verdwijnt zet het op leeg.
    Een status die niet "gespeeld" is, maakt het aantal toeschouwers leeg, want de database staat dat niet toe.
  - Een invoer die niets verandert, schrijft niets en komt niet in het logboek.
    Het formulier kan niet teruggeven wat de import van een doelpunt bewaart: de link naar de pagina van de doelpuntenmaker en zijn naam zoals Wikipedia hem schrijft.
    Een doelpunt van ons is daarom hetzelfde als het dezelfde speler heeft, en een ander doelpunt als de naam in hoofdletters en kleine letters overeenkomt.
    Een doelpunt dat niet veranderde, houdt zijn link en zijn naam als de redacteur een ander doelpunt aanpast.
  - Een wijziging van Wikipedia die voor die wedstrijd wachtte in `match_changes`, vervalt bij een invoer (`replaced`): de invoer is nieuwer.
    Anders zou `pnpm run import:changes accept` de invoer later ongemerkt overschrijven.
  - "Weghalen" zet alleen terug wat nog een markering heeft.
    Een onderdeel dat Wikipedia al overnam, blijft zoals het is.
    Vult een redacteur zo'n onderdeel later opnieuw in, dan wordt de momentopname van dat onderdeel ververst met wat Wikipedia toen had: weghalen zet het terug naar Wikipedia en niet naar vóór de eerste invoer.
    De import leest daarna weer wat Wikipedia zegt.
  - De onderdelen zonder markering volgen Wikipedia zoals bij elke wedstrijd, maar zonder de beoordeling van _Een wijziging van Wikipedia krijgt een betrouwbaarheid, en een verdachte wijziging wacht_: de beoordeling kijkt naar de hele wedstrijd, en de wedstrijd is al van de redactie.
    Een wedstrijd met een markering telt niet mee voor de grens van zes wedstrijden in een run, en wordt niet verwijderd als hij van de pagina verdwijnt.
  - Voor de import is een aangepaste wedstrijd eigen invoer, ook voor `import:season`: dezelfde code leest elk seizoen.
  - Een uitslag staat in de lijst, het logboek en de waarschuwing met een en-streep ("2–1"), zoals de schrijfwijzer van Redactie het vraagt.
  - Er is geen scherm voor het verleden: de lijst toont het lopende seizoen, en alleen een beheerder ziet haar.
- **Later:** vervangt voor de plaats van de opslag de beslissing van 25 oktober 2026 uit het issue (een aanpassing naast de gelezen waarde); de rest ervan blijft: een aanpassing geldt tot Wikipedia hetzelfde zegt of een beheerder haar weghaalt.
- **Later:** zie _De beheerschermen voor een wedstrijd zijn een tabel met een filter en een brede pagina met een zijbalk_: de lijst toont nu ook oudere seizoenen, met een seizoenskeuze.
  De rest blijft: alleen een beheerder ziet haar.
- **Later:** zie _Wikipedia houdt de uitslag, het verslag houdt de rest_ in `hosting-en-data/`: de doelpunten van een wedstrijd met een verslag zijn die van het verslag, en `match_goals` heeft daarvoor de kolommen `appearance_id` en `assist_appearance_id`.
  De markering `goals_edited` en de rest van deze beslissing blijven zoals ze zijn.
- **Alternatieven:** een aparte tabel met aanpassingen die elke query eroverheen legt (veel plekken en een groot risico op vergeten); de gelezen waarde overschrijven zonder markering (de volgende import maakt de verbetering ongedaan, en niemand ziet wat van de redactie is).
- **Later:** zie _De doelpunten van een wedstrijd met een verslag bewerk je alleen in het verslag_ in `site/` (7 november 2026): een verslag van #829 zet ook `goals_edited`, en de import houdt dan de doelpunten met hun spelers (`appearance_id`) vast.
- **Later:** zie _Een vierde deel in `match_edits` voor de gegevens van een wedstrijd_ (9 november 2026): de tabel markeert sinds #969 ook de toeschouwers, de scheidsrechter, het stadion en de opmerking.
- **Later:** zie _Een naam die Wikipedia alleen korter of voller schrijft, is geen afwijking_: een doelpunt met zo'n naam is geen ander doelpunt, en ook niet "hetzelfde".
- **Later:** zie _Een doelpunt houdt de gegevens van zijn scorer als alleen de tijd of de strafschop verandert_ in `site/` (20 december 2026, #2236).
