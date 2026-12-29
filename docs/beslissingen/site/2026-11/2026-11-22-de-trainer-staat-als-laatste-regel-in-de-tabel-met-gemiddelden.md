# De trainer staat als laatste regel in de tabel met gemiddelden

- **Datum:** 22 november 2026
- **Besluit:** het gemiddelde van de hoofdtrainer staat als laatste regel van de tabel met gemiddelden, na een zwaardere lijn, als "Robin Veldman (trainer)", met dezelfde kolommen als de spelers (#1479).
  Dat geldt voor de kaart Uitblinker op de wedstrijdpagina, voor de uitslag op `/fans/uitblinker`, en voor de tussenstand in de tabel "Jouw cijfers en de tussenstand", waar zijn regel nu zijn gemiddelde heeft in plaats van een streepje.
  De drempel is die van de spelers: onder vijf cijfers staat "nog te weinig cijfers".
  De trainer is nooit de uitblinker en krijgt nooit de zegel; die blijft bij de beste speler.
  Een wedstrijd zonder gemiddelde voor de trainer heeft geen regel voor hem, en dat geldt ook voor een dag met twee mogelijke hoofdtrainers, want daar is niemand om een cijfer te geven.
  Voor een oude wedstrijd komt het gemiddelde uit `match_coach_ratings` met de bron `oude-fansite` (#1502), onder dezelfde bronregel als de spelers; voor een nieuwe uit dezelfde tabel met de bron `fans`.
  De regel staat alleen op een kaart die er al is: een wedstrijd met minder dan vijf supporters toont alleen het aantal, en een wedstrijd zonder rijen voor spelers toont geen tabel.
  Staat de instelling van de Uitblinker uit, dan staat het cijfer voor de trainer nergens, ook niet bij oude wedstrijden, want alles loopt langs dezelfde controle.
  De cijfers van een geblokkeerd account tellen ook voor de trainer niet mee, zoals bij de spelers (#1476): `coach_ratings` krijgt een kolom `blocked` (migratie 0107), `closeAccount` zet die bij een geblokkeerd account, en het exportplan zet haar ook voor een account dat nu geblokkeerd is.
  `recountRatingsOf` rekent bij blokkeren en vrijgeven ook het gemiddelde van de trainer opnieuw uit, met `writeCoachAverages`, die net als `writeAverages` de rij van de bron `fans` van de wedstrijd weghaalt en opnieuw schrijft; `closeRatingWindows` gebruikt dezelfde functie.
  Een trainer wiens cijfers allemaal wegvallen, heeft geen rij meer.
- **Waarom:** zo krijgt de trainer dezelfde behandeling als de spelers, zonder dat de prijs voor de uitblinker bij hem terechtkomt, en de blokkade houdt het gemiddelde schoon voor wie ook de trainer een cijfer gaf.
- **Alternatieven:** een eigen kaart voor de trainer; de trainer bij de spelers in de tabel zetten.
- **Let op:** het seizoencijfer van de trainer en een ranglijst van trainers zijn er niet; daar is geen ontwerp voor.
- **Later:** zie _Fans staat op elke omgeving aan, zonder instelling per onderdeel_ (16 december 2026, #2149): het cijfer voor de trainer hangt niet meer aan een instelling.
- **Later:** de onderdelen van Fans heten nu Foarsizzing (was Prognose), Útblinker (was Uitblinker), Fankwis (was Fantest) en Fan ’e tribune (was Van de tribune); zie _De onderdelen van Fans hebben Friese namen: Foarsizzing, Útblinker, Fjouwer, Fankwis en Fan ’e tribune_ en _De adressen van de onderdelen van Fans volgen hun Friese namen_.
- **Later:** de trainer kan nu wel de uitblinker van een wedstrijd worden, maar niet de Útblinker van het jaar; zie _De trainer kan de uitblinker van een wedstrijd worden, maar niet de Útblinker van het jaar_ (26 december 2026, #2682).
- **Later:** zie _In de Útblinker op de wedstrijdpagina staat de trainer in de rangorde tussen de spelers_ (29 december 2026, #2925); de andere tabellen houden de laatste regel.
