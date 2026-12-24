# De wedstrijdpagina toont de nieuwe cijfers pas als het venster sluit

- **Datum:** 22 november 2026
- **Besluit:** de kaart Uitblinker op de pagina van een nieuwe wedstrijd is voor iedereen gelijk.
  Zolang het venster openstaat, zegt de kaart hoeveel supporters al cijfers gaven en wanneer de uitslag komt ("De uitslag staat hier vanaf donderdag 26 november, 20.00 uur").
  Er staat een link "Geef je cijfers", en er zijn geen gemiddelden en geen zegel.
  Zonder cijfers is er geen kaart.
  Is het venster dicht, dan staat er de zegel "Uitblinker van de wedstrijd", dezelfde tabel als bij een oude wedstrijd (Speler, Gem, Cijfers, de regels van vijf cijfers en van het aantal cijfers bij een gelijk gemiddelde; sinds 22 november 2026 meer cijfers eerst, zie _De tabel van de Uitblinker staat op gemiddelde, de beste bovenaan_) en "31 supporters gaven cijfers.".
  Gaven er minder dan vijf supporters cijfers, dan staat alleen het aantal.
  Een nieuwe wedstrijd heeft geen bronregel: de cijfers zijn die van onze eigen supporters.
  De kaart leest de gemiddelden van de bron `fans` uit `match_player_ratings`, die de import schrijft als het venster sluit, en het aantal van het venster één keer per minuut; nooit losse cijfers.
  De schakelaar van de Uitblinker zet de kaart uit, voor nieuwe en voor oude wedstrijden.
  Op `/fans/uitblinker` ziet een supporter die alle cijfers gaf de tussenstand in de kolom Gem (Speler, Jij, Gem), met de uitblinker in tekst gemarkeerd; een speler met minder dan vijf cijfers heeft "nog te weinig cijfers".
  Is het venster dicht, dan staat onder de kaart "Volgende wedstrijd" de uitslag voor iedereen, en in de smalle kolom de zachte kaart "Uitblinkers 2026/27" met een regel per wedstrijd (component `WinnerList`).
  Op `/fans` toont de kaart van de Uitblinker de zegel "Uitblinker vorige wedstrijd" van de laatste wedstrijd met een uitslag.
- **Waarom:** de pagina van een wedstrijd blijft zo voor iedereen gelijk en te cachen, en wie meedoet, krijgt zijn beloning op een pagina die niet gecachet wordt.
  De gemiddelden verschijnen pas als het venster sluit, anders sturen ze de cijfers die nog komen.
- **Alternatieven:** de gemiddelden tijdens het venster tonen (de cijfers worden dan beïnvloed); ze op de wedstrijdpagina tonen voor wie is ingelogd (een pagina die per persoon verschilt).
- **Let op:** een venster dat gesloten is, maar waarvan de import de gemiddelden nog niet schreef (hoogstens een kwartier), toont geen kaart op de wedstrijdpagina.
  De trainer staat er niet in; die komt met #1479.
- **Later:** zie _De trainer staat als laatste regel in de tabel met gemiddelden_ (22 november 2026): de trainer staat nu als laatste regel in de tabel met gemiddelden, op de wedstrijdpagina en op `/fans/uitblinker`.
- **Later:** zie _Op de pagina Uitblinker staat altijd de kaart Eerdere winnaars_ (25 november 2026): de sterke kaart "Eerdere winnaars" vervangt de zachte kaart en staat er altijd, ook zonder uitblinker.
- **Later:** zie _Fans staat op elke omgeving aan, zonder instelling per onderdeel_ (16 december 2026, #2149): de schakelaar is weg: de kaart staat bij nieuwe en bij oude wedstrijden.
- **Later:** zie _Een tijd is overal "20:00", zonder "uur", uit één functie_ in `redactie/` (16 december 2026, #2169): de kaart zegt "De uitslag staat hier vanaf donderdag 26 november om 20:00".
- **Later:** zie _Fans heeft minder tekst: geen ranglijst per jaar bij de Fantest en geen tussenstand bij de Uitblinker_ (21 december 2026, #2267): voor het sluiten ziet een supporter op `/fans/uitblinker` alleen de eigen cijfers, zonder kolom Gem, zonder "nog te weinig cijfers" en zonder uitblinker in tekst.
- **Later:** de onderdelen van Fans heten nu Foarsizzing (was Prognose), Útblinker (was Uitblinker), Fankwis (was Fantest) en Fan ’e tribune (was Van de tribune); zie _De onderdelen van Fans hebben Friese namen: Foarsizzing, Útblinker, Fjouwer, Fankwis en Fan ’e tribune_ en _De adressen van de onderdelen van Fans volgen hun Friese namen_.
- **Later:** zie _Een achtste reeks kleine vondsten_ (#2298, 21 december 2026): `WinnerList` is verwijderd, omdat geen pagina het nog gebruikt.
