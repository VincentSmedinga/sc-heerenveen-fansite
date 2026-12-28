# De andere knoppen in Fans die alleen naar een pagina gaan, zijn links in een balk of gewone links

- **Datum:** 21 december 2026
- **Besluit:** een knop in Fans die alleen naar een pagina gaat, is een link in de balk (`Card.Strip`) onderaan een kaart, of een gewone link (#2315).
  Een knop die iets indient of verandert, blijft een knop.
  - "Over de laatste wedstrijd" en "Over een speler" zijn twee links in één blauwgroene balk van de kaart "Schrijf een verhaal".
    Zonder wedstrijd om over te schrijven staat alleen "Over een speler" in de balk.
  - De pagina van een verlopen link of code zet haar kop (nog steeds de h1), de uitleg en de balk met "Stuur een nieuwe" of "Vraag een nieuwe link" in een kaart.
    "Naar Fans" blijft een gewone link eronder, dus het toetsenbord gaat van de kop naar de link in de balk en dan naar "Naar Fans".
  - Op de bevestiging van het opheffen staan kop, uitleg, de rode knop "Ja, hef mijn account op" en een blauwe balk met "Nee, terug" in een kaart.
    Die link heeft de pijl naar links vóór de tekst (`icon="arrow-left"`).
  - Op de pagina "Account opheffen" zijn "Account opheffen" en "Toch maar niet" twee links in een rode balk onderaan de kaart, en op Mijn account is "Account opheffen" de link in de rode balk van de kaart met dezelfde kop.
    Er is geen `Button` meer op die pagina.
  - Onder de tabel van Útblinker is "Wijzigen" een gewone `Link` met een pijl naar `?wijzigen=1`, op een eigen regel.
    Er is daar geen kaart, dus geen balk.
- **Waarom:** een link ziet er nooit uit als een knop, en een formulier om te navigeren is een omweg die een schermlezer als knop leest; zie _Een knop die alleen naar een pagina gaat, is een link in een balk onderaan de kaart_ in `designsysteem/`.
  Een balk hoort bij een kaart, dus een pagina zonder kaart zet haar kop, uitleg en link in een kaart.
  De balk van "Account opheffen" is rood, ook op de bevestiging, omdat de stap iets weghaalt.
- **Alternatieven:** de balk zonder kaart op de pagina (een balk tot de rand van een pagina is geen balk van een kaart); een gewone link in plaats van een balk op de pagina's zonder kaart.
- **Later:** de site noemt een tekst van een fan nu een stukje: de koppen en links heten "Schrijf een stukje"; zie _Een tekst van een fan in Fan ’e tribune heet een stukje_ (28 december 2026, #2825).
