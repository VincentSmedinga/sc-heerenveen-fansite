# De punten van de Prognose zijn die van de oude Fansite en worden bij het lezen berekend

- **Datum:** 21 november 2026
- **Besluit:** de telling is die van de oude Fansite, ongewijzigd, en staat in één pure functie, `predictionPoints` in `packages/shared/src/prediction-points.ts`.
  De ruststand en de eindstand tellen apart.
  Voor de eindstand: precies goed 20; anders de uitkomst goed 10; daarbovenop 5 als precies één van de twee doelpuntentallen goed is.
  Voor de ruststand de helft naar beneden: 10, 5 en 2.
  Het doelsaldo levert niets op.
  De kaart "Punten" en de uitleg bij een wedstrijd lezen dezelfde constanten (`pointsPerPart`), zodat de tabel en de som niet uit elkaar kunnen lopen.
- **Waarom:** de bewaarde punten van de oude voorspellingen kloppen met deze telling, en de site kan zeggen "de telling van de oude Fansite".
- **Alternatieven:** een eigen telling met punten voor het doelsaldo.

- **Datum:** 21 november 2026
- **Besluit:** voor de uitslag telt de stand na 90 minuten plus blessuretijd (`after_ninety_*` als die er is, anders `goals_*`), ook bij een wedstrijd met verlenging.
  De ruststand telt uit elke bron (`redactie`, `goals`, `oude-fansite`) zodra hij bekend is.
  Een afgelaste of uitgestelde wedstrijd geeft geen punten en telt niet mee in het aantal en het totaal.
  Een wedstrijd zonder bekende ruststand geeft alleen eindpunten: de ruststandpunten zijn dan nog niet bekend, en dat is niet nul.
- **Waarom:** de voorspelling gaat over de eindstand van de reguliere tijd, en een supporter die 1–1 voorspelt, wil geen punten missen omdat er verlenging was.
- **Alternatieven:** de stand na verlenging tellen (een gelijkspel na 90 minuten wordt dan een uitslag die niemand voorspelde).

- **Datum:** 21 november 2026
- **Besluit:** punten worden nooit opgeslagen, ook niet in de tabel `predictions`.
  De lijst van een supporter wordt bij elk bezoek gelezen, zodat een voorspelling die net is opgeslagen er meteen in staat.
  Wat voor iedereen geldt en zwaar is, de cijfers van "Zo deed iedereen het", wordt per wedstrijd vijf minuten gecachet met `cacheForKey`, zodat een gecorrigeerde uitslag ze binnen die tijd corrigeert.
  Een geblokkeerd account telt in die cijfers niet mee, een opgeheven account wel (zijn voorspelling is gedaan).
  Bij minder dan vijf voorspellingen staat alleen het aantal, geen gemiddelde.
- **Waarom:** een gecorrigeerde uitslag corrigeert zo de punten van iedereen zonder herberekening, en een supporter ziet zijn eigen wijziging niet vijf minuten te laat.
- **Alternatieven:** punten bewaren bij de voorspelling en bij een correctie herberekenen; ook de lijst van een supporter cachen (een net opgeslagen voorspelling ontbreekt dan tot vijf minuten).
- **Let op:** de database laat een ruststand alleen toe bij een gespeelde wedstrijd (`matches_half_time_within_the_result`, #1445).
  De ruststandpunten kunnen dus pas verschijnen met de uitslag.
  De functie en de kaart kennen een wedstrijd met alleen een ruststand al; de ruststand eerder invoeren vraagt een wijziging van die regel in een eigen issue.

- **Datum:** 21 november 2026
- **Besluit:** de pagina `/fans/prognose` toont onder de kaart "Volgende wedstrijd" de kaart "Jouw voorspellingen": de laatste vijf wedstrijden, met de link "Alle 13 voorspellingen" naar dezelfde pagina met `?alle=ja`.
  Eronder staat de kaart "Je punten" van de laatste wedstrijd met een uitslag.
  In de smalle kolom staan "Zo deed iedereen het" en "Punten".
  De plekken in de stand en bij een wedstrijd (de twee andere kerncijfers) en de link "Spelregels" komen met #1451 en #1455.
- **Waarom:** het ontwerp wil de lijst kort en de punten in één blik; de plekken hebben een ranglijst nodig die er nog niet is.
- **Alternatieven:** de hele lijst altijd tonen (lang na een seizoen); een aparte pagina voor de lijst (twee plekken die uit elkaar lopen).
- **Later:** de kop van de kaart is op 22 november 2026 veranderd (#1559): "X punten" met "Y voorspellingen" klein erachter, en de regel eronder vervalt (zie _De kop van de kaart Jouw voorspellingen is het totaal_).

- **Datum:** 20 november 2026
- **Besluit:** voor de aftrap toont de wedstrijdpagina alleen het aantal voorspellingen van de Prognose.
  De verdeling komt vanaf de aftrap.
- **Waarom:** zo blijft elke voorspelling van de supporter zelf, en niemand kan de menigte kopiëren.
- **Alternatieven:** de verdeling voor de aftrap tonen, zoals de oude Fansite deed.

- **Datum:** 20 november 2026
- **Besluit:** op bestaande pagina's verschijnen alleen groepscijfers van de Prognose, nooit een persoonlijk beeld of een schermnaam.
- **Waarom:** zo blijft elke publieke pagina voor iedereen gelijk en cachebaar, en blijft alles wat persoonlijk is onder `/fans`.
- **Alternatieven:** een persoonlijke kaart op de wedstrijdpagina zelf.

- **Datum:** 21 november 2026
- **Besluit:** elk spel heeft zijn eigen kaart op de wedstrijdpagina, met het spel als kop en "Van supporters" erboven of eronder, in de volgorde Uitblinker, Prognose, Fjouwer.
  Er is geen gezamenlijke kaart Fans.
  Op de pagina van een wedstrijd met verslag staat de kaart Prognose in de smalle kolom, boven de bronvermelding; op de voorbeschouwing staat hij onder "Onze schutters" en boven "Nieuws".
- **Waarom:** een spel dat uit staat of niets te tonen heeft, laat zo geen gat, en elk issue bouwt zijn eigen kaart zonder die van een ander aan te raken.
- **Alternatieven:** één kaart Fans met een regel per spel.
- **Later:** zie _De kaarten in de smalle kolom van een wedstrijdpagina staan in één sectie_ (26 november 2026): op de voorbeschouwing staat de kaart Prognose onder "Onze schutters" en boven "Onderling" en "Nieuws".
  Op de pagina van een wedstrijd staat hij in de sectie "Van de fans en de bron".
- **Later:** zie _De kaarten van de fans staan op elk scherm direct onder de uitslag_ (30 november 2026): op de pagina van een wedstrijd met verslag staat de kaart Prognose in de rij onder de uitslag, in de sectie "Van de fans".
- **Later:** zie _De kaart Prognose staat op de pagina van een komende wedstrijd zolang het formulier openstaat, ook zonder voorspellingen_ (2 december 2026): de kaart Prognose heeft dan niet altijd iets te tonen.
  Een spel zonder iets te tonen heeft nog steeds geen kaart na de aftrap, en bij een komende wedstrijd waarvoor het formulier niet openstaat.
- **Later:** zie _Fans staat op elke omgeving aan, zonder instelling per onderdeel_ (16 december 2026, #2149): er is geen spel meer dat uit kan staan.
  Een kaart zonder iets te tonen blijft weg.

- **Datum:** 21 november 2026
- **Besluit:** de cijfers van de kaart Prognose komen uit één lezing per wedstrijd (`matchCrowd`), een minuut gecachet voor elk van de twee standen: voor de aftrap en vanaf de aftrap.
  De lezing voor de aftrap bevat alleen het aantal, zodat wat supporters voorspelden dan ook niet in het geheugen van de server staat.
  Bij minder dan vijf voorspellingen staat ook na de wedstrijd alleen het aantal.
  Een eindstand die minder dan drie keer is voorspeld, valt onder "anders".
  Een geblokkeerd account telt niet mee en een opgeheven account wel, volgens `countsInPrognose`, de regel die ook de ranglijsten en "Zo deed iedereen het" gebruiken.
  Of het formulier open staat, bepaalt de pagina zelf bij elk bezoek, omdat het van de klok afhangt en voor iedereen gelijk is.
  De opmaak van de cijfers is het component `PredictionCrowd` in het designsysteem, zodat de gesloten kaart op `/fans/prognose` en de kaart op de oude wedstrijden (#1457) dezelfde tekst en grafieken gebruiken.
- **Waarom:** de pagina van een wedstrijd blijft voor elke bezoeker gelijk en vraagt de database weinig; een minuut houdt de cijfers na de uitslag vers.
- **Alternatieven:** de cijfers bij elk bezoek berekenen (zwaar bij een drukke wedstrijd); vijf minuten cachen (de verdeling staat dan te lang achter de aftrap aan).
- **Later:** sinds _De ranglijst van de Prognose is er per seizoen en per wedstrijd_ (21 november 2026) staan de plekken in de kaart "Je punten" en staat de kaart "Stand" in de smalle kolom.
- **Later:** zie _De gespeelde eindstand staat altijd als gemarkeerde rij in de lijst van de Prognose_ (4 december 2026): na de wedstrijd valt de gespeelde eindstand niet meer onder "anders", maar staat hij in een eigen rij, ook bij minder dan drie voorspellingen.
- **Later:** zie _Elk spel heeft vier kaarten in de zijkolom en dezelfde indeling_ (21 december 2026, #2269): de kaart "Punten" heet nu "Spelregels", en "Zo deed iedereen het" is de kaart "Vorige ronde" in de zijkolom.
- **Later:** zie _De Prognose toont drie volle kaarten, en je voorspellingen staan op een eigen pagina_ (21 december 2026, #2272): de kaarten "Jouw voorspellingen" en "Je punten" op `/fans/prognose` vervallen.
  De voorspellingen staan op `/fans/prognose/je-voorspellingen`, en de punten van één wedstrijd staan daar per onderdeel, met een van vier uitkomsten.
- **Later:** de onderdelen van Fans heten nu Foarsizzing (was Prognose), Útblinker (was Uitblinker), Fankwis (was Fantest) en Fan ’e tribune (was Van de tribune); zie _De onderdelen van Fans hebben Friese namen: Foarsizzing, Útblinker, Fjouwer, Fankwis en Fan ’e tribune_ en _De adressen van de onderdelen van Fans volgen hun Friese namen_.
