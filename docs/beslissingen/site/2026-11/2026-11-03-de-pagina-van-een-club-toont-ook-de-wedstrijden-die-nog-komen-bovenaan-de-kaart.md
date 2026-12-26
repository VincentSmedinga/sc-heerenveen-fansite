# De pagina van een club toont ook de wedstrijden die nog komen, bovenaan de kaart Wedstrijden

- **Datum:** 3 november 2026
- **Besluit:** de kaart Wedstrijden op de pagina van een club toont ook elke wedstrijd tegen die club die nog komt (#669).
  - **Wat telt als komend** is wat Programma onder het programma zet: `programmeOf` in `src/matches.ts` is de ene regel voor allebei (`overviewOf` en `upcomingOf` in `src/opponents.ts` gebruiken hem).
    Een geplande wedstrijd, een uitgestelde en een wedstrijd zonder aanvangstijd van een dag die nog niet voorbij is, staan erbij; een wedstrijd die begonnen is zonder uitslag staat er niet bij.
  - **Alle competities, en de keuze telt mee:** zonder maximum, en bij `?competitie=eredivisie` valt een bekerwedstrijd weg, zoals bij de gespeelde wedstrijden.
    De schakelaar staat er ook als de club alleen een komende bekerwedstrijd heeft.
  - **Dezelfde kaart, dezelfde lijst, geen onderkoppen:** de komende wedstrijden staan vóór de gespeelde in de lijst van de kaart, onder de rij Laatste wedstrijden.
    Een komende wedstrijd heeft geen uitslag en een andere regel (`Match`, met de competitie), en dat is genoeg om hem van een gespeelde te onderscheiden.
    Zonder komende wedstrijden is de kaart zoals hij was.
  - **De regel is `Match`**, met de competitie in de regel zoals in Programma: de dag en tijd met het stadion, de clubs, en de competitie met de ronde, zonder seizoen en zonder toeschouwers of scheidsrechter.
    De wedstrijden staan op datum, de eerstvolgende bovenaan; een uitgestelde staat waar zijn datum hem zet, zoals in Programma.
  - **Een club die we nog niet speelden** (een promovendus) met een komende wedstrijd heeft de kaart met alleen die wedstrijden, zonder zin: dat er geen uitslag staat, zegt genoeg.
    Heeft de club niets gespeeld en niets dat komt, dan staat er buiten de kaart de zin "We hebben nog niet tegen deze club gespeeld." zoals eerder.
    De zijkolom met Onze uitslagen en Stadion(s) blijft weg, want die hebben gespeelde wedstrijden nodig.
    De bronvermelding komt wel, in een zijkolom met alleen de bron, want de komende wedstrijden komen van dezelfde pagina's van Wikipedia; ze telt de seizoenen van de komende wedstrijden mee.
- **Waarom:** wie een club zoekt, wil ook weten wanneer en waar we hem weer treffen, op één plek voor alle wedstrijden tegen die club.
  Eén regel voor wat komt, in Programma en hier, voorkomt dat de twee pagina's het oneens zijn over een uitgestelde of een begonnen wedstrijd.
- **Alternatieven:** een eigen kaart voor de komende wedstrijden, erboven of in de zijkolom; de keuze voor de competitie negeren, zoals de kaart Stadion doet; alleen de eerstvolgende wedstrijd tonen; een zin "we spelen niet meer tegen deze club" als er niets komt (fout als het programma nog niet gepubliceerd is); `ShortMatch` als regel, zoals de gespeelde wedstrijden; twee onderkoppen, "Komende wedstrijden" en "Gespeelde wedstrijden", en een zin onder de tweede voor een club die we nog niet speelden (de projecteigenaar wilde geen koppen; het ontbreken van een uitslag zegt genoeg).
- **Later:** zie _`Match` is voor een volledige lijst, `ShortMatch` voor een selectie_ (4 november 2026): `ShortMatch` voor de gespeelde wedstrijden is vervallen.
  De kaart Wedstrijden heeft sindsdien één soort regel, `Match`, voor de komende en de gespeelde wedstrijden; een komende wedstrijd valt nog altijd op omdat hij geen uitslag heeft.
- **Later:** de volgorde van de wedstrijden die nog komen is op de kaart Wedstrijden van een club omgekeerd (zie _De kaart Wedstrijden van een club heeft een keuze Alle, Thuis en Uit en toont de wedstrijden die nog komen van ver naar dichtbij_, 19 november 2026): de verst weg eerst, de eerstvolgende laatst.
  Programma houdt de eerstvolgende bovenaan, en `upcomingOf` geeft hem nog zo; de kaart draait hem om.
- **Later:** zie _Alleen de kaart Programma toont de aankondiging_ (14 december 2026): Programma heeft ook wedstrijden met twee mogelijke tegenstanders, die niet op de pagina van een club staan.
- **Later:** zie _Een club met alleen onbekende uitslagen zegt dat we tegen haar speelden_ (26 december 2026, #2667).
