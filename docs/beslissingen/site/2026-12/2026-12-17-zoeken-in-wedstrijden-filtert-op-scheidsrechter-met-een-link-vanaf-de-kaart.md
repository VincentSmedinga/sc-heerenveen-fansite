# Zoeken in wedstrijden filtert op scheidsrechter, met een link vanaf de kaart Scheidsrechters

- **Datum:** 17 december 2026
- **Besluit:** Zoeken in wedstrijden heeft een rij "Scheidsrechter" met een keuzelijst, onder Land van de tegenstander (#1227).
  Het adres is `?scheidsrechter=<naam>`, met de naam zoals die in de database staat, zonder spaties aan de randen.
  - **Naam is naam:** twee schrijfwijzen zijn twee scheidsrechters, zoals de kaart Scheidsrechters ze telt.
    Het land achter een buitenlandse naam, zoals "(Zwe)", hoort bij de naam.
    Een paar herstelt de redactie in het formulier van de wedstrijd; de kaart en het filter volgen dat.
    De lijst met de gevallen staat in #2184.
  - **Een naam die niet voorkomt,** valt weg uit het adres, zoals een onbekende club.
    Een wedstrijd zonder bekende scheidsrechter valt af zodra het filter is gezet en staat in geen telling.
  - **De lijst:** de namen op achternaam, zoals de kaart sorteert, met het aantal wedstrijden erachter; een gekozen scheidsrechter blijft erin, ook met 0.
  - **De links:** elke rij van de kaart Scheidsrechters, bij een seizoen en bij alle seizoenen, en van de lijstpagina `/wedstrijden/rondom/scheidsrechters` is een link naar Zoeken, met de scheidsrechter, het seizoen van de pagina en de keuze van competitie.
    De rijkop is de link, zoals in de andere tabellen met een link naar Zoeken (zie _Wedstrijden · Cijfers linkt de cijfers naar de wedstrijden erachter in Zoeken_); een schermlezer hoort daarna "toon de 31 wedstrijden onder Danny Makkelie".
    Het aantal in de link is dat van Zoeken en dus dat van de rij.
    Een scheidsrechter zonder wedstrijden in de keuze krijgt geen link.
- **Waarom:** de kaart toont onze balans onder een scheidsrechter, en wie die ziet, wil zijn wedstrijden zien.
  Op de naam zoals hij is opgeslagen tellen de kaart, de lijstpagina en het filter allemaal hetzelfde, dus het aantal in een link klopt altijd.
  Een oude link blijft werken als een naam later verdwijnt.
- **Alternatieven:** schrijfwijzen eerst samenvoegen met een lijst die iemand moet bijhouden; een naam die niet bestaat laten eindigen in "niet gevonden"; een eigen kolom met een link naast de cijfers (de tabel met getallen kent geen cel met een link, en een kolom breder maken is slecht op een telefoon).
- **Later:** zie _De site neemt de naam van een scheidsrechter uit zijn eigen gegeven_ (20 december 2026, #2241).
  Het adres houdt de naam, nu die uit `referees`, en twee schrijfwijzen van één man zijn één keuze.
- **Later:** zie _De scheidsrechters in Nederland staan op aantal wedstrijden, op een eigen kaart en pagina_ (20 december 2026, #2244): de links staan op de kaart "Scheidsrechters in Nederland" en op `/wedstrijden/rondom/scheidsrechters/nederland`, en Europese wedstrijden tellen daar niet mee.
