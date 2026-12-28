# Vier afgekapte lijsten over spelers krijgen een weg naar de rest

- **Datum:** 26 december 2026
- **Besluit:** Matchwinnaars van een seizoen, Vaakst raak tegen, Cijfers van de fans en het zoeken naar een speler laten niemand meer weg (#2647).
  - Matchwinnaars van een seizoen en Vaakst raak tegen tonen de eerste plaatsen en hebben de rest achter een knop (`ShowAll`): "Toon alle N matchwinnaars" en "Toon alle N clubs".
    De zin over de groep die er niet bij paste, staat er zolang de lijst dicht is (`closedNote`).
    Staat er op de eerste plaats een groep van meer dan drie, dan staan er alleen de zin en de knop.
  - Vaakst raak tegen telt, zoals eerder, alleen clubs waartegen de speler minstens twee keer scoorde.
  - Cijfers van de fans eindigt bij meer dan vijf wedstrijden met "Alle N wedstrijden met cijfers".
    Die link gaat naar `/spelers/<speler>/cijfers`: elke wedstrijd met vijf cijfers of meer, per seizoen en de nieuwste eerst, met de keuze van competitie.
    De pagina noemt geen fan, en is er alleen voor spelers bij wie de kaart ernaar linkt.
    De keuze "Welke lijst" van de andere lijstpagina's staat er niet: die hoort bij de kaart Per seizoen.
  - Zoeken op `/spelers/zoeken` toont alle gevonden spelers.
    Woorden houden minstens twee tekens.
    Op de kopie van acceptatie vindt de ruimste zoekvraag die we probeerden ("a.") 385 van de 481 spelers in 7 ms.
- **Waarom:** kort op de kaart, en toch alles te bereiken.
  Tot ongeveer twintig rijen is een knop genoeg; de cijfers van een speler kunnen er honderden zijn, dus die krijgen een pagina.
  De zoekpagina is zelf de pagina met de uitkomst.
- **Alternatieven:** de lijsten zo laten; een knop bij het zoeken; de grens van tien houden; langere woorden eisen bij het zoeken.
- **Nadeel:** een zoekvraag van twee tekens kan honderden spelers geven.
- **Later:** zie _Op de pagina met cijfers staat het cijfer vooraan en groot_ en _Op de pagina met cijfers staat de wedstrijd in de korte vorm_ (26 december 2026, #2672).
  De pagina met cijfers toont een wedstrijd niet meer zoals de andere lijsten van een speler.
- **Later:** zie _Bij een speler die weg is, staat het oudste seizoen bovenaan_ (28 december 2026, #2831): op `/spelers/<speler>/cijfers` staat bij een speler die weg is het oudste eerst.
