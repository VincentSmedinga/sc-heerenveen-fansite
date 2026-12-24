# De tabel van de Uitblinker staat op gemiddelde, de beste bovenaan

- **Datum:** 22 november 2026
- **Besluit:** de tabel met gemiddelden staat op gemiddelde, het hoogste eerst.
  Bij een gelijk gemiddelde gaat de speler met meer cijfers voor, ook bij het kiezen van de uitblinker.
  Spelers met minder dan vijf cijfers staan onder de anderen in de volgorde van de opstelling, en de trainer blijft de laatste regel.
  Dezelfde volgorde geldt voor de tussenstand na het opslaan.
- **Waarom:** een bezoeker zoekt de beste spelers en leest de tabel van boven naar beneden.
  Een gemiddelde met meer cijfers heeft meer steun.
  Zo staat de uitblinker altijd bovenaan.
- **Alternatieven:** de volgorde van de opstelling houden; bij een gelijk gemiddelde de speler met minder cijfers voorrang geven (de regel uit #1467, de oude regel van de Fansite); de tussenstand in de volgorde van de opstelling laten.
- **Let op:** `orderRatings` en `uitblinkerOf` in `apps/site/src/fans/match-ratings.ts` zijn de enige plek van deze regel.
  De tabel op de wedstrijdpagina (oud en nieuw), de gesloten wedstrijd en de tussenstand op `/fans/uitblinker`, de lijst met uitblinkers van het seizoen en het label "Uitblinker" bij de laatste wedstrijden op de pagina van een speler gebruiken ze.
  Een gelijk gemiddelde met een gelijk aantal cijfers beslist de volgorde van de opstelling, en op de pagina van een speler dezelfde volgorde.
  Het formulier blijft alfabetisch, en de ranglijst van het seizoen en de uitblinker van het jaar houden hun eigen regel.
  De gemiddelden in de database veranderen niet, alleen de uitblinker bij een gelijk gemiddelde met een verschillend aantal cijfers.
- **Later:** zie _Fans heeft minder tekst: geen ranglijst per jaar bij de Fantest en geen tussenstand bij de Uitblinker_ (21 december 2026, #2267): er is geen tussenstand meer op `/fans/uitblinker`; de tabel na het opslaan volgt de opstelling.
- **Later:** de onderdelen van Fans heten nu Foarsizzing (was Prognose), Útblinker (was Uitblinker), Fankwis (was Fantest) en Fan ’e tribune (was Van de tribune); zie _De onderdelen van Fans hebben Friese namen: Foarsizzing, Útblinker, Fjouwer, Fankwis en Fan ’e tribune_ en _De adressen van de onderdelen van Fans volgen hun Friese namen_.
