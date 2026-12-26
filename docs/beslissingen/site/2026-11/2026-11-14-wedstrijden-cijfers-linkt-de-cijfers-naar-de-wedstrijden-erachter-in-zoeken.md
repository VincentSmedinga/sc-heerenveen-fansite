# Wedstrijden · Cijfers linkt de cijfers naar de wedstrijden erachter in Zoeken

- **Datum:** 14 november 2026
- **Besluit:** Cijfers heeft geen filters naast de werkbalk.
  Wie verder wil kijken, volgt een link naar Zoeken in wedstrijden, met de filters van het getal ingevuld, het bereik van de pagina (het seizoen, of geen seizoen bij alle seizoenen) en de gekozen competitie.
  - **Eén hulpfunctie** (`cijfers-search.ts`) bouwt elk adres met `searchHref` en telt de wedstrijden met `findMatches` van Zoeken zelf.
    Het getal in de link is dus het getal dat Zoeken toont.
    Een test houdt het gelijk aan de getallen op de kaarten, met verzonnen wedstrijden.
  - **De tekst** van een link zegt wat je krijgt, met het aantal: "Toon de 111 wedstrijden met 0–0".
    In een tabel is de link de rijkop, met de rest van de zin voor een schermlezer erachter.
    Een link die geen wedstrijd zou vinden, blijft weg.
  - **Deze kaarten** krijgen een link: Hoe vaak welke uitslag (elke uitslag), Thuis en uit (thuis en uit), De nul gehouden (`zij=0`), Records (onze zeges, de grootste eerst) en Per competitie (de rijen, met de competitie erbij).
    Een getal waarvoor Zoeken geen filter heeft, zoals de scheidsrechter (#1227), krijgt geen link.
  - **Het verschil met een kaart:** Zoeken telt een gelijkspel dat een strafschoppenserie besliste als gelijkspel, en de kaarten als winst of verlies.
    De link naar onze zeges telt dus minder wedstrijden dan "gewonnen" op de kaart Thuis en uit.
  - **De competitie:** de keuze Competitie op Cijfers is de Eredivisie en de Eerste divisie, en dat zijn bij Zoeken twee waarden.
  - **Het ontwerp** toont één link onder de kaart Hoe vaak welke uitslag; het issue vraagt een link bij elke uitslag in de lijst, en die is er.
- **Waarom:** de getallen op Cijfers zijn een ingang: wie "111 keer 0–0" ziet, wil die wedstrijden zien, en snijden doet Zoeken al.
- **Alternatieven:** filters op Cijfers zelf; een getal in de link dat de kaart telt in plaats van Zoeken; links voor alle kaarten, ook die Zoeken nog niet kan filteren.
- **Later:** zie _Een zoeklink onder een kaart heet "Alle … wedstrijden …" en staat onderaan_ en _Bij alle seizoenen ontbreken de links met een heel groot resultaat_ (30 november 2026).
  De link onder een kaart heet nu "Alle … wedstrijden …", Records heeft geen link meer en Thuis en uit alleen bij een seizoen.
  De links in de rijen van een tabel heten nog "Toon de …".
- **Later:** zie _Cijfers is zes themapagina's in de balk van Wedstrijden_ (#1812): dit geldt nu voor de themapagina's, en Per competitie staat op Beker en Europa.
- **Later:** zie _Per competitie staat op Historie en volgt de schakelaar_ (4 december 2026, #1938): Per competitie staat nu op Historie, en haar rijen linken zoals hier.
- **Later:** zie _De nul gehouden toont bij een seizoen twee lijsten, Thuis en Uit_ (7 december 2026, #2002): De nul gehouden linkt alleen bij alle seizoenen naar Zoeken.
  Bij een seizoen staan alle wedstrijden op de kaart zelf.
- **Later:** zie _Zoeken in wedstrijden filtert op scheidsrechter, met een link vanaf de kaart Scheidsrechters_ (17 december 2026, #1227): de scheidsrechter heeft een filter, en de rijen van de kaart Scheidsrechters linken naar Zoeken.
- **Later:** zie _Wedstrijden zoeken kiest wie de strafschoppen won, en de links van de standen gebruiken dat_ (26 december 2026, #2630): de link bij een stand kiest ook de strafschoppen, zodat hij evenveel wedstrijden opent als de kaart telt.
- **Later:** Zoeken telt een strafschoppenserie als winst of verlies, net als de kaarten; zie _Wedstrijden zoeken telt een strafschoppenserie als winst of verlies_ (26 december 2026).
