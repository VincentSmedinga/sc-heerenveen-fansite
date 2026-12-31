# Een wedstrijd zonder opstelling is in `MatchBars` een grijze lijn met een vraagteken

- **Datum:** 8 december 2026
- **Besluit:** in `MatchBars` is een wedstrijd zonder opstelling een grijze lijn op de grond, met een klein vraagteken erboven waar de reeks minstens 8 pixels breed is (#2022).
  - **Een reeks:** opeenvolgende plaatsen `no-line-up` zijn één reeks, ook een losse.
    `MatchBars` voegt ze zelf samen tot één element over evenveel kolommen (`grid-column: span n`), zodat de site één plaats per wedstrijd blijft geven.
  - **De lijn:** 2 pixels hoog op de grond, zo hoog als de grondlijn van Niet gespeeld, over de plaatsen en de openingen ertussen.
  - **Het vraagteken:** 11 pixels, vet, midden boven de reeks en 4 pixels van de grond, in de kleur van de lijn.
    Het komt uit de CSS (`content: '?'`), dus zoeken op de pagina vindt het niet en een schermlezer leest het niet voor.
    Elke reeks is een container, en onder 8 pixels breed verdwijnt het vraagteken (`@container (inline-size < 8px)`).
    De maat staat in de nieuwe token `--hf-match-bars-unknown-font-size`, in pixels zoals de balkjes, zodat het vraagteken bij grote tekst zijn maat houdt.
  - **Kleur:** de rol `--hf-colour-chart-hatch` heet voortaan `--hf-colour-chart-unknown`, met dezelfde kleuren: grijs 600 in licht (5,92:1 op het zachte vlak) en staal 500 in donker (3,76:1).
  - **Legenda:** het vlakje van Geen opstelling is een stukje van de lijn met het vraagteken erboven; het groeit met de tekst mee, zoals de andere vlakjes.
  - **Geforceerde kleuren:** de lijn en het vraagteken zijn `GrayText`, zoals de grondlijn van Niet gespeeld.
    Ze verschillen in vorm: doorlopend tegen onderbroken, en het vraagteken waar ruimte is.
- **Waarom:** op een telefoon en in de zijkolom zijn de plaatsen een paar pixels breed, en dan werd de arcering een grijze vlek die meer opviel dan de gespeelde wedstrijden.
  Een lijn op de grond is rustig, en het vraagteken zegt zonder legenda dat we het niet weten.
  Als de site de reeksen zelf samenvoegt, geeft hij geen plaats per wedstrijd meer, en dat maakt de gegevens lastiger.
  Een vraagteken in de tekst van de pagina zou zoeken op de pagina in de war brengen.
  Een maat in em zou met de tekst meegroeien, en de test van de dichtheid staat geen maat in pixels in een onderdeel toe; daarom een token in `typography.css`.
- **Alternatieven:** alleen de grijze lijn, zonder vraagteken (het rustigst, maar je hebt de legenda nodig); de arcering houden, maar 8 pixels hoog (bekend, maar op balkjes van 2 pixels nog steeds een grijze vlek); de arcering over de volle hoogte zoals eerst; de reeksen samenvoegen in `apps/site`; de token alleen een andere beschrijving geven; het vraagteken in em, zodat het met de tekst meegroeit.
- **Later:** zie _Een wedstrijd met onbekende minuten is in `MatchBars` een streepje met een vraagteken_ (30 december 2026): een vraagteken staat nu ook boven zo'n wedstrijd.
