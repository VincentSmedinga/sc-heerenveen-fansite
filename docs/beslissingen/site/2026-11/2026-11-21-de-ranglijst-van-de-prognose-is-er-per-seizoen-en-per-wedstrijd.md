# De ranglijst van de Prognose is er per seizoen en per wedstrijd

- **Datum:** 21 november 2026
- **Besluit:** de Prognose heeft een ranglijst per seizoen en per wedstrijd, op `/fans/prognose/stand`, met een keuze tussen "Seizoen" en "Per wedstrijd".
  Een weergave zoals "laatste vijf wedstrijden" kan later.
  Een seizoen telt alleen wedstrijden met een uitslag, en een wedstrijd zonder voorspellingen toont één regel tekst.
- **Waarom:** de oude Fansite had er ook twee, en een ranglijst die midden in het seizoen begint, bevoordeelt niemand.
- **Alternatieven:** een doorlopende ranglijst over alle seizoenen.

- **Datum:** 21 november 2026
- **Besluit:** gerangschikt wordt op punten.
  Bij gelijke punten gaat degene met de meeste precieze eindstanden voor, dan degene met de meeste precieze ruststanden, anders delen ze een plaats en wordt het volgende nummer overgeslagen.
- **Waarom:** het beloont wie het vaakst het hele resultaat goed had.
  De oude Fansite zette degene met minder voorspellingen voorop; dat laat wie weinig meedoet hoger eindigen.
- **Alternatieven:** de oude regel (minder voorspellingen eerst).

- **Datum:** 21 november 2026
- **Besluit:** een geblokkeerd account telt nergens meer mee, ook niet in de groepscijfers van een wedstrijd.
  Een supporter die zijn schermnaam niet toont (de schakelaar "Naam in de standen") heeft geen rij maar telt wel mee in het aantal ("9e van 54") en in de groepscijfers.
  Een opgeheven account heeft geen naam en dus geen rij, maar zijn voorspelling telt mee in het aantal.
  Die regel staat op één plek, `countsInPrognose` en `hasRankingRow` in `apps/site/src/fans/prediction-results.ts`, zodat de stand, de plekken en de groepscijfers van de wedstrijdpagina hetzelfde beslissen.
- **Waarom:** zo zijn de cijfers eerlijk, en het volgt de Uitblinker, waar de cijfers van een geblokkeerd account ook niet meer meetellen.
- **Alternatieven:** een geblokkeerd account in de groepscijfers laten, zonder rij.

- **Datum:** 21 november 2026
- **Besluit:** de plaatsen gaan over de rijen die te zien zijn: wie zijn naam verbergt, neemt geen plaats in.
  Het getal achter "van" is wel iedereen die meetelt.
- **Waarom:** de tabel heeft zo geen gaten in de nummers die verraden dat iemand zijn naam verborg.
- **Alternatieven:** de plaats onder iedereen die meetelt berekenen, met gaten in de tabel.

- **Datum:** 21 november 2026
- **Besluit:** er is geen minimumaantal wedstrijden.
  De kolom V laat zien hoeveel voorspellingen een totaal waard is.
- **Waarom:** een drempel schrikt nieuwe supporters af en vraagt om een uitleg.
- **Alternatieven:** een minimum van enkele wedstrijden.

- **Datum:** 21 november 2026
- **Besluit:** de ranglijst wordt per seizoen en per wedstrijd vijf minuten gecachet met `cacheForKey`, en de lijsten van seizoenen en wedstrijden ook.
  Een adres met een seizoen of wedstrijd die geen voorspellingen heeft, leest de cache niet: de sleutels komen alleen uit die lijsten.
  De keuze werkt zonder JavaScript: de wedstrijd kiest een gewoon formulier met de knop "Toon", het seizoen de SeasonPicker, en de keuze tussen "Seizoen" en "Per wedstrijd" is zonder script twee gewone links.
  Het adres van een seizoen is `?seizoen=2026-27`, zoals bij de andere pagina's met een seizoen.
- **Waarom:** een bezoeker kan elk adres verzinnen, en een sleutel per adres vult het geheugen van de server.
- **Alternatieven:** de ranglijst bij elk bezoek berekenen (zwaar na een seizoen met veel voorspellingen).
- **Later:** zie _Stand Prognose wisselt met SwitchLinks_ (25 november 2026, #1660): de keuze tussen "Seizoen" en "Per wedstrijd" is de gewone schakelaar, ook zonder JavaScript.

- **Datum:** 21 november 2026
- **Besluit:** kaarten in de smalle kolom naast een hoofdkaart gebruiken het zachte oppervlak van Card.
  De stand is daarop de uitzondering en gebruikt het sterke oppervlak, met de rij van de supporter in een diepere blauwe tint en "Jij" achter de schermnaam.
- **Waarom:** de stand is de kaart waar het oog heen moet, en de andere kaarten zijn bijzaak.
- **Alternatieven:** alle kaarten in de smalle kolom wit of zand.

- **Datum:** 21 november 2026
- **Besluit:** de lijsten Eruit en Erin van een wissel volgen de gekozen kant en de minuut, en één regel zegt wie er op een minuut op het veld staat of op de bank zit: `squadAt` in `packages/shared/src/match-report.ts`.
  De server (`play`), het volledige formulier (`squadOnRows` in `apps/site/src/beheer/report-fields.ts`, waar `playersOnPitch` nu op leunt) en het scherm Bijhouden gebruiken die ene functie.
  Met JavaScript toont Bijhouden alleen spelers van het gekozen team, zonder teamnaam, en het volledige formulier laat in Erin ook weg wie al in een andere wissel erin komt of van het veld is gestuurd.
  Een speler die niet meer past blijft met een toelichting in de lijst; een andere kant maakt de gekozen spelers leeg, met een regel met `role="status"`.
  Zonder JavaScript blijft alles zoals het was, en de server weigert nu ook op het scherm Bijhouden een wissel die niet kan, met de fout bij Eruit of Erin.
- **Waarom:** een lijst van beide teams met de teamnaam in elke keuze is lang en traag te lezen, en een wissel die niet kan merkt de redacteur anders pas na het opslaan.
  Eén regel voorkomt dat de lijst en de server van mening verschillen.
- **Later:** het scherm Bijhouden bewaarde tot nu toe een wissel die een regel afkeurde (zoals een speler die eruit gaat zonder op het veld te staan) en vroeg om controle in het volledige formulier.
  Voor een wissel geldt dat niet meer: die wordt geweigerd.
  Een doelpunt en een kaart blijven bewaard.
- **Alternatieven:** de keuzes niet beperken en alleen de server laten weigeren; zonder JavaScript een tweede stap voor de kant en de minuut; een gekozen speler die niet meer past stilletjes uit de lijst halen; de gekozen spelers behouden bij een andere kant.

- **Datum:** 22 november 2026
- **Besluit:** de voorpagina heeft één kaart Fans, met een rij per spel dat aan staat en nu open is.
  De kaart is openbaar en voor elke bezoeker gelijk: er staat niets persoonlijks in, ook niet of de bezoeker al heeft voorspeld.
  De kaart staat in de smalle kolom, onder de wedstrijden en de stand en boven het forum, op het zachte oppervlak en zonder watermerk, want het is geen kaart van een spel.
  De rij van de Prognose komt uit dezelfde regel als het formulier (`predictionMatches`) en heeft geen eigen regel.
  De kaart leest de wedstrijd in de lezing die de voorpagina al doet, en leest geen cookie: zo blijft de pagina voor iedereen gelijk.
  Staan accounts of het spel uit, is er geen open wedstrijd of is de aftraptijd onbekend, dan is er geen rij, en zonder rij ook geen kaart.
  De rij komt uit het component OpenGameList: de naam van het spel, een gedachtestreepje, één zin, en de link aan het eind.
- **Waarom:** de voorpagina blijft zo cachebaar, en een bezoeker ziet in één oogopslag wat er te doen is.
  Persoonlijke gegevens horen onder `/fans`.
- **Alternatieven:** een kaart per spel op de voorpagina; een persoonlijke kaart voor wie is ingelogd.
- **Later:** op 25 november 2026 is de kaart Fans vervangen door een kleine kaart per open spel, en is `OpenGameList` weg (zie _Elk open spel heeft een kleine kaart op de voorpagina, onder het forum_, #1645).
  De kaarten blijven openbaar, voor iedereen gelijk en zonder cookie.
- **Later:** zie _Fans staat op elke omgeving aan, zonder instelling per onderdeel_ (16 december 2026, #2149): er is geen instelling meer voor accounts of voor een spel.
- **Later:** de onderdelen van Fans heten nu Foarsizzing (was Prognose), Útblinker (was Uitblinker), Fankwis (was Fantest) en Fan ’e tribune (was Van de tribune); zie _De onderdelen van Fans hebben Friese namen: Foarsizzing, Útblinker, Fjouwer, Fankwis en Fan ’e tribune_ en _De adressen van de onderdelen van Fans volgen hun Friese namen_.
