# De Prognose toont drie volle kaarten, en je voorspellingen staan op een eigen pagina

- **Datum:** 21 december 2026
- **Besluit:** `/fans/prognose` toont de drie wedstrijden die je kunt voorspellen als drie volle kaarten onder elkaar, zonder uitklappers (#2272).
  De eerste heet "Voorspel de volgende wedstrijd", de volgende "Voorspel ook de wedstrijd daarna", elk met de tegenstander voor een schermlezer.
  Een bezoeker ziet alleen de eerste wedstrijd, met het inlogformulier in de kaart.
  De regel "Jouw voorspelling" boven de velden is er nog voor een schermlezer en niet meer te zien, en de tekst "Na 90 minuten plus blessuretijd" met de link naar de spelregels staat niet meer onder het formulier: ze staan in de kaart "Spelregels".
- **Besluit:** de kaarten "Jouw voorspellingen" en "Je punten bij deze wedstrijd" vervallen op de spelpagina.
  `/fans/prognose/je-voorspellingen` komt in de plaats, in de zijkolom bereikbaar met "Al je voorspellingen" in de kaarten "Je punten" en "Vorige ronde".
  De pagina toont één blok per wedstrijd met een uitslag, de nieuwste eerst, met de dag, de clubs en de punten samen.
  Rust en Eind zijn twee regels in het blok, elk met wat je voorspelde, de uitslag, de uitkomst en de punten.
  De pagina toont dit seizoen; "Eerdere seizoenen" laat via `?alle=ja` alle seizoenen zien, en alleen als die er zijn.
  Een wedstrijd zonder uitslag, een afgelaste en een lopende wedstrijd hebben er geen blok.
  Zonder inlog stuurt de pagina door naar het inloggen en daarna terug.
- **Besluit:** een onderdeel heeft een van vier uitkomsten, elk met een teken en een woord: "Alles goed" (de score klopt), "Uitslag goed" (winst, gelijk of verlies klopt, ook als er een getal bij klopt), "Eén getal goed" (de goals van één club kloppen) en "Niets goed".
  De uitkomst staat op elke regel (Rust en Eind), niet op het blok: het blok heeft alleen het totaal.
  De kaart die de uitkomsten uitlegt heet "Zo lees je het" en staat in de zijkolom van de nieuwe pagina, tussen "Je punten" en "Spelregels".
- **Besluit:** de schakelaar voor de herinnering staat alleen op Mijn account.
  De regel met "Instellen" onder de bevestiging van een opgeslagen voorspelling vervalt.
- **Waarom:** het vinkje en het kruisje waren dubbelzinnig bij een voorspelling die punten gaf zonder juist te zijn.
  Een 4–1 bij een 3–0 is iets anders dan een score die precies klopt, en dat zie je nu zonder kleur.
  De spelpagina heeft alleen nog wat je nodig hebt om te voorspellen.
- **Alternatieven:** de kaart met je voorspellingen op de spelpagina houden; de uitkomst per blok in plaats van per onderdeel (een 4–1 bij een 3–0 en een 0–0 bij een 1–0 in één blok vragen twee woorden); de vier uitkomsten met alleen kleur (niet te onderscheiden zonder kleur).
- **Keuze bij het bouwen:** de kaarten na de eerste kregen de kop uit het ontwerp ("Voorspel ook de wedstrijd daarna"), terwijl het issue alleen de kop van de eerste noemt.
  Een bezoeker ziet alleen de eerste kaart, dus de link "Voorspel ook" op de pagina van een wedstrijd verwijst voor een bezoeker naar een anker dat er niet is; dan opent de pagina bovenaan.
- **Later:** de onderdelen van Fans heten nu Foarsizzing (was Prognose), Útblinker (was Uitblinker), Fankwis (was Fantest) en Fan ’e tribune (was Van de tribune); zie _De onderdelen van Fans hebben Friese namen: Foarsizzing, Útblinker, Fjouwer, Fankwis en Fan ’e tribune_ en _De adressen van de onderdelen van Fans volgen hun Friese namen_.
- **Later:** zie _De wedstrijden na de volgende op Foarsizzing delen één kaart en één formulier_ (21 december 2026, #2326): de tweede en de derde wedstrijd delen één kaart, "Voorspel alvast de wedstrijden daarna", met één formulier en één knop; de kop "Voorspel ook de wedstrijd daarna" bestaat niet meer.
