# Doelpunten in een wedstrijd is een staafgrafiek met twee staven per aantal, en de tabel staat altijd open

- **Datum:** 2 december 2026
- **Besluit:** Doelpunten krijgt de kaart "Doelpunten in een wedstrijd" (anker `doelpunten-in-een-wedstrijd`), in de brede kolom onder Doelpunten per kwartier, bij een seizoen en bij Alle seizoenen (#1823).
  Het is een staafgrafiek met twee staven per aantal doelpunten, verticaal, met de tabel er altijd bij.
  - **De telling:** de gespeelde wedstrijden met een uitslag in de gekozen competitie, per aantal doelpunten dat we maakten en kregen (0, 1, 2, 3, 4 of meer).
    Het zijn dezelfde wedstrijden en dezelfde stand als bij De nul gehouden (`playedMatchesOf`): na een verlenging de stand erna, een strafschoppenserie nooit, en een wedstrijd zonder uitslag niet.
    De minuten van de doelpunten spelen geen rol.
    Het aantal wedstrijden waarin we niets kregen is dat van De nul gehouden en van de kerncijfers, en een test controleert dat.
  - **De indeling:** de legenda (Gemaakt, Gekregen), de grafiek, de zin en de tabel, zoals `BarChart.WithTable` die zet.
    Daar staat de tabel naast de grafiek en de zin eronder, maar pas vanaf 40rem.
    De brede kolom van Doelpunten is 558 pixels breed, dus de tabel staat op deze pagina altijd onder de zin, net als op een telefoon.
    Naast elkaar past niet: de tabel met haar hele kopjes is 309 pixels breed en de grafiek 26rem, samen ongeveer 757 pixels.
    Of de kolom breder moet worden, is aan de projecteigenaar.
  - **De zin** staat onder de grafiek: "In 7 wedstrijden scoorden we niet." en "In 9 wedstrijden hielden we de nul."
    Bij één staat "In 1 wedstrijd".
    Gebeurde het nooit, dan staat er "We scoorden in elke wedstrijd." en "We hielden niet één keer de nul."
  - **Zonder uitslag geen kaart.**
    Een keuze zonder wedstrijd in het seizoen telt al alle wedstrijden.
    De kaart ontbreekt dus alleen als er helemaal geen uitslag is, en dan toont de pagina zijn zin in plaats van de kaarten.
- **Waarom:** je vergelijkt per aantal wat we maakten en kregen, en de tabel geeft dezelfde cijfers aan wie de grafiek niet ziet.
  De grafiek is voor een schermlezer verborgen en de tabel is zijn tekst.
- **Alternatieven:** horizontale paren; twee ringen en een tabel zoals Doelpunten per kwartier; twee losse staafgrafieken; de tabel achter "Toon tabel".
- **Later:** sinds 7 december 2026 heet de legenda Voor en Tegen (zie _Doelpunten in een wedstrijd en de ring Doelsaldo zeggen Voor en Tegen_).
