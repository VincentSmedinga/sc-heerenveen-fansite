# De kaart Uitblinker staat bij de oude wedstrijden, achter de schakelaar van de Uitblinker

- **Datum:** 20 november 2026
- **Besluit:** de uitblinker van een wedstrijd is de speler met het hoogste gemiddelde bij minstens vijf cijfers.
  Bij gelijk gemiddelde wint de speler met minder cijfers.
- **Waarom:** dit is de regel van de oude Fansite, en een uitblinker op twee cijfers zegt niets.
- **Alternatieven:** bij gelijk gemiddelde twee uitblinkers; een andere drempel.
- **Later:** zie _De tabel van de Uitblinker staat op gemiddelde, de beste bovenaan_ (22 november 2026): bij een gelijk gemiddelde wint de speler met meer cijfers, en de tabel staat op gemiddelde in plaats van in de volgorde van de opstelling.

- **Datum:** 20 november 2026
- **Besluit:** de wedstrijdpagina krijgt een kaart per spel van supporters (Uitblinker, Prognose, Fjouwer), elk met als meta "Van supporters", en geen kaart "Fans" voor alles samen.
  De kaarten staan in de smalle kolom na de opstellingen en vóór Nieuws, in die volgorde.
- **Waarom:** een bezoeker zoekt het spel, en niet het hoofdstuk.
  Een spel dat uit staat of niets te tonen heeft, laat dan geen lege kaart achter.
- **Alternatieven:** één kaart Fans met drie delen.
- **Later:** zie _De kaarten van de fans staan op elk scherm direct onder de uitslag_ (30 november 2026): de kaarten staan in de rij onder de uitslag, voor de opstelling, in dezelfde volgorde.
- **Later:** zie _Fans staat op elke omgeving aan, zonder instelling per onderdeel_ (16 december 2026, #2149): een spel kan niet meer uit staan; een kaart zonder iets te tonen blijft weg.

- **Datum:** 22 november 2026
- **Besluit:** de pagina van een wedstrijd van de oude Fansite (`dataSource` is `oude-fansite`) toont de kaart Uitblinker met de cijfers van toen, vóór de kaart Prognose.
  Bovenaan staat de zegel Winner met het label "Uitblinker van de wedstrijd", de naam en "Gemiddelde van 31 cijfers".
  Heeft geen enkele speler vijf cijfers, dan is er geen zegel en staat er alleen de tabel.
  Daaronder staat een tabel met een bijschrift en de kolommen Speler, Gem en Cijfers, in de volgorde van de opstelling uit het verslag.
  De uitblinker heeft in zijn regel het label "Uitblinker" in tekst.
  Een speler met minder dan vijf cijfers heeft in Gem de tekst "nog te weinig cijfers" en geen gemiddelde.
  Een speler die niet in de opstelling van het verslag staat, bijvoorbeeld omdat hij niet meer in de selectie zit, komt achteraan, op naam.
  Onder de tabel staat "Cijfers van bezoekers van de Fansite, 2001 tot 2007." in kleine letters.
  De kaart staat achter de schakelaar van de Uitblinker (`FANS_UITBLINKER`): staat het onderdeel uit, dan is er geen kaart en vraagt de pagina de cijfers niet op.
  Een wedstrijd zonder cijfers heeft geen kaart.
  De gemiddelden en de aantallen komen één keer per minuut per wedstrijd uit `match_player_ratings` (`oldMatchRatings`), alleen die van de oude Fansite; de nieuwe cijfers komen met #1472.
  De trainer staat er nog niet in: zijn cijfer komt met #1479.
- **Waarom:** het zijn gegevens van hetzelfde spel, dus ze komen samen met het spel online.
  De kolom Cijfers laat zien waarom een speler geen gemiddelde heeft.
- **Alternatieven:** alleen de uitblinker tonen, zonder tabel; de cijfers op de kaart van de Prognose zetten.
- **Later:** sinds _De wedstrijdpagina toont de nieuwe cijfers pas als het venster sluit_ (22 november 2026) heeft ook een nieuwe wedstrijd deze kaart, zonder bronregel, en lezen beide dezelfde tabel en dezelfde tabelweergave.
- **Later:** zie _De trainer staat als laatste regel in de tabel met gemiddelden_ (22 november 2026): de trainer staat nu als laatste regel in de tabel van de kaart, met de cijfers van toen en dezelfde bronregel.
- **Later:** zie _Fans staat op elke omgeving aan, zonder instelling per onderdeel_ (16 december 2026, #2149): de schakelaar is weg.
  Een wedstrijd zonder cijfers heeft nog steeds geen kaart.
- **Later:** de onderdelen van Fans heten nu Foarsizzing (was Prognose), Útblinker (was Uitblinker), Fankwis (was Fantest) en Fan ’e tribune (was Van de tribune); zie _De onderdelen van Fans hebben Friese namen: Foarsizzing, Útblinker, Fjouwer, Fankwis en Fan ’e tribune_ en _De adressen van de onderdelen van Fans volgen hun Friese namen_.
- **Later:** op de wedstrijdpagina staat de tabel achter "Alle cijfers"; zie _Útblinker en Foarsizzing zijn op de wedstrijdpagina kort, met de rest achter een uitklapper_ (29 december 2026, #2891).
