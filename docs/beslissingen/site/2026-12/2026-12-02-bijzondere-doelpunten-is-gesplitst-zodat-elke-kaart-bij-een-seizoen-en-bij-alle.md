# Bijzondere doelpunten is gesplitst, zodat elke kaart bij een seizoen en bij alle seizoenen bestaat

- **Datum:** 2 december 2026
- **Besluit:** de kaart Bijzondere doelpunten komt niet terug op Doelpunten van Spelers.
  Haar delen zijn drie kaarten die er wel zijn, bij een seizoen en bij alle seizoenen (#1887):
  - **Records** is wit, in de brede kolom na Doelpuntenmakers (`#records`).
    De regels zijn de meeste doelpunten in één wedstrijd, de jongste en de oudste doelpuntenmaker en het snelste doelpunt.
    Bij alle seizoenen staat de meeste doelpunten in één seizoen erbij, en noemt elke regel het seizoen.
    Bij een seizoen vervalt die regel, want de bovenste rij van Doelpuntenmakers zegt het al (`playerRecordsOf` met `scope` `season`).
  - **Hattricks** is zacht, in de zijkolom (`#hattricks`).
    Bij alle seizoenen is het de kaart van Cijfers: het aantal, de spelers met de meeste en elke hattrick achter "Toon meer".
    Bij een seizoen staan onder "Hattricks" de spelers die er een maakten, met "2×" bij een speler die het vaker deed, en onder "Dubbelslagen" de spelers met twee doelpunten in één wedstrijd.
    Een speler met een hattrick staat in die wedstrijd niet ook bij de dubbelslagen, en kan er in een andere wedstrijd wel een hebben.
    Zonder hattricks staat er "Nog geen", en bij een seizoen dat voorbij is "Geen".
  - **Strafschoppen** is zacht, in de zijkolom na Hattricks (`#strafschoppen`).
    De zin is "3 van de 65 doelpunten was een strafschop (5%)", met een nul als getal ("0 van de 65") en bij één doelpunt in woorden.
    Een aandeel dat naar 0 afrondt, staat als "minder dan 1%", zodat een strafschop er nooit uitziet als geen.
    Bij alle seizoenen staan boven de zin de eerste vijf plaatsen van de spelers met de meeste strafschoppen.
  - **De eigen doelpunten** zijn een kerngetal van Doelpunten (#1886) en hebben geen kaart.
  - **Zonder doelpunt van ons** zijn er geen Records, Hattricks en Strafschoppen: een seizoen waarvan we geen doelpunten kennen heeft er niets over te zeggen.
  - **Onder elke kaart** staat met `DataLine` van hoeveel wedstrijden we de doelpunten niet kennen, zoals onder Doelpuntenmakers.
  - **De volgorde:** brede kolom Doelpuntenmakers, Records; zijkolom Hattricks, Strafschoppen, Doelpunten per linie en bij alle seizoenen Doelpunten per land.
    Matchwinnaars (#1892) komt later tussen Doelpuntenmakers en Records.
  - **De kaarten op Cijfers** blijven tot #1890 zoals ze zijn, ook de kaart Bijzondere doelpunten.
- **Waarom:** de kaart Bijzondere doelpunten bestond alleen bij een seizoen, en Records, Hattricks en Strafschoppen benut alleen bij alle seizoenen.
  De kaarten nemen een lijst wedstrijden, dus een seizoen is dezelfde berekening op minder wedstrijden.
  Zo heeft elke kaart van Doelpunten beide bereiken, en past de pagina bij haar seizoenskiezer met "Alle seizoenen".
- **Alternatieven:** de kaart Bijzondere doelpunten houden bij een seizoen en de drie kaarten alleen bij alle seizoenen; Records ook bij een seizoen met de meeste doelpunten in een seizoen (de eerste rij van Doelpuntenmakers zegt het al).
- **Later:** zie _De pagina Hattricks toont elke hattrick, en de kaart linkt er altijd heen_ (13 december 2026, #2059): bij alle seizoenen toont de kaart Hattricks niet meer elke hattrick.
  Ze houdt het aantal en de spelers met de meeste, en linkt naar de pagina met alle hattricks.
- **Later:** zie _Hattricks, dubbelslagen en strafschoppen staan in één kaart_ (23 december 2026, #2485): Hattricks en Strafschoppen zijn op Doelpunten weer één kaart, met het anker `#hattricks-en-strafschoppen`.
- **Later:** zie _Een top 5 houdt een gelijke stand tot drie namen, en een grotere groep wordt een zin_ (25 december 2026, #2611): de top 5 van Strafschoppen en Hattricks over alle seizoenen zet een grote gelijke stand aan de rand in een zin.
- **Later:** zie _Per linie staat bij Wedstrijden › Doelpunten en niet bij Spelers_ (26 december 2026): Doelpunten per linie staat niet meer in de zijkolom van Spelers.
- **Later:** zie _Meerdere doelpunten en Strafschopnemers zijn twee kaarten_ (27 december 2026, `2026-12-27-meerdere-doelpunten-en-strafschopnemers-zijn-twee-kaarten.md`).
