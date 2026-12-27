# De kaarten Assists, Minuten en Alle spelers lezen alleen de verslagen, en zeggen hoeveel wedstrijden ze tellen

- **Datum:** 7 november 2026
- **Besluit:** `/spelers` krijgt drie kaarten met cijfers uit de verslagen van #828, die #493 vroeg (#832): de ranglijsten Assists en Minuten en de tabel Alle spelers.
  Ze tellen alleen de wedstrijden die een verslag met status `klaar` hebben, in de competities die de schakelaar van #406 kiest, en zeggen het onder de kaart: "Op basis van 12 van de 14 gespeelde wedstrijden."
  Hebben alle gespeelde wedstrijden een verslag, dan staat er "Op basis van alle 14 gespeelde wedstrijden."
  - **Een seizoen zonder verslag dat `klaar` is,** heeft de kaarten niet en geen zin erover; de balk "Op deze pagina:" heeft er dan ook geen links naar.
    Heeft het seizoen wel een verslag, maar niet in de gekozen competitie, dan blijven de kaarten staan met "Er is nog geen assist in de verslagen" en "Op basis van 0 van de 12 gespeelde wedstrijden", zodat de pagina niet verspringt als je de schakelaar omzet.
  - **Waar ze staan:** Alle spelers staat in de hoofdkolom onder de Selectie, want de tabel is breed.
    Assists en Minuten staan achteraan in de zijkolom, voor de bronvermelding.
    De balk noemt ze in die volgorde.
  - **De ranglijsten** hebben de top 5, met alle spelers die een plek delen, zoals de doelpuntenmakers: wie evenveel heeft, deelt de plek en de volgende plek wordt overgeslagen.
    Een speler zonder assists of zonder minuten staat er niet in, en bij gelijke aantallen telt de achternaam.
  - **De tabel** heeft een rij voor elke speler die in een verslag stond, dus ook een speler van de bank die niet inviel, met nullen.
    De volgorde is minuten en dan achternaam.
    De kolommen zijn G gespeeld (ook als invaller), B basis, I invallers, M minuten, D doelpunten, A assists, Y geel en R rood (**Later:** zie _De tabel Alle spelers begint met minuten, basis, gewisseld en ingevallen_ hieronder: de kolommen en hun volgorde zijn veranderd); een geel-rode kaart telt als een gele en een rode, en dat staat onder de tabel.
    De minuten zijn vet, want de lijst is erop gesorteerd.
  - **De letters** komen uit `tableColumns`, dat er zes bij krijgt (B, I, M, A, Y en R); A was gereserveerd voor deze tabel.
    G is al gelijk en gespeeld, dus de gele kaarten hebben Y.
  - **De bron:** onder elke kaart en onder het plaatje staat "Bron: eigen administratie".
    Daarmee loopt deze kaart vooruit op de bronvermelding van #831: zodra die er is, neemt de pagina die over.
  - **Een geel-rode kaart en een rode kaart** tellen als de kaarten die ze zijn; de minuten van een speler die eruit ging of werd weggestuurd, zijn die van `minutesPlayed` (zie _Minuten gespeeld tellen op de klok, in hele minuten_ in `hosting-en-data/`).
- **Waarom:** de lezer moet weten hoe compleet een cijfer is, en een seizoen waarvan we de helft hebben, mag toch iets tonen.
  Zo kunnen oudere seizoenen later volgen zonder dat een kaart verandert.
- **Alternatieven:** alleen tonen als elke wedstrijd een verslag heeft (de kaart blijft dan maanden weg); stilzwijgend de cijfers van Wikipedia aanvullen (twee bronnen in één getal); een eigen letter voor geel en rood die op G en R lijkt (G is al twee woorden).
- **Later:** vervangt de kaarten die #493 vroeg, en vult _De cijfers van een speler staan in een eigen tabel, per seizoen en competitie_ in `importer/` aan.
- **Later:** sinds 1 december 2026 zegt de kaart van een afgelopen seizoen "In de verslagen van 2007/08 staat geen assist." (#1835); zie _Elke tekst van een afgelopen seizoen noemt dat seizoen_ in `site/`.
- **Later:** zie _Spelers · Cijfers heeft de kaarten Negentig minuten, Starters en Finishers_ (2 december 2026): drie kaarten lezen ook alleen de verslagen en zeggen hoeveel wedstrijden ze tellen, zoals Assists en Minuten.
- **Later:** zie _De kaarten Minuten tonen het deel van de speeltijd_ (7 december 2026): Minuten toont per plaats een percentage, en de tabel Alle spelers nummert zijn rijen (zie _Alle spelers nummert zijn rijen_).
- **Later:** zie _De kaarten Assists, Betrokken bij doelpunten, Invallers die scoorden en Minuten per doelpunt staan op Doelpunten, in twee gelijke kolommen_ (21 december 2026): Assists staat op Doelpunten, met dezelfde telling, dezelfde regel over de wedstrijden zonder verslag en dezelfde ankers.
- **Later:** zie _De cijfers van spelers tellen elk verslag met onze elf basisspelers_ (25 december 2026): voor de cijfers van onze spelers telt elk verslag met onze elf basisspelers, ook als het niet af is.
- **Later:** zie _De tabellen van een selectie hebben geen rijen met alleen nullen: wie niet speelde, staat eronder_ (25 december 2026): de tabel heeft geen rij meer voor wie niet speelde.
- **Later:** zie _Een ranglijst van assists komt pas vanaf 70%_ en _0 assists in een seizoen onder de grens is een streepje_ (25 december 2026): de kaart Assists toont niet altijd de top 5, en een 0 in de tabel Alle spelers is niet altijd een 0.
- **Later:** zie _Een top 5 houdt een gelijke stand tot drie namen, en een grotere groep wordt een zin_ (25 december 2026, #2611).
- **Later:** zie _Twee keer geel in een wedstrijd telt als 1 gele en 1 rode kaart_ (26 december 2026, #2638): geel en daarna geel-rood in een wedstrijd telt als 1 gele en 1 rode kaart, niet als 2 gele.
- **Later:** zie _De kaarten heten Speeltijd per speler en Beslissing_.
