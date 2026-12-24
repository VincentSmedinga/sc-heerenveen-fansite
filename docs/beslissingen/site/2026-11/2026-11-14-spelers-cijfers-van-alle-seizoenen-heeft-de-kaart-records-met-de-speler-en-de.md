# Spelers · Cijfers van alle seizoenen heeft de kaart Records, met de speler en de wedstrijd of het seizoen erbij

- **Datum:** 14 november 2026
- **Besluit:** bovenaan de zijkolom van `/spelers/cijfers/alle` staat de zachte kaart "Records" (#1221, onderdeel van #1207), gebouwd zoals de kaart Records van Wedstrijden · Cijfers: een rustige naam boven elke waarde.
  - **De vijf records:** de meeste doelpunten in één seizoen, de meeste in één wedstrijd, de jongste en de oudste doelpuntenmaker, en het snelste doelpunt.
    Een eigen doelpunt telt niet, een strafschop wel, en een wedstrijd waarvan we de doelpunten niet kennen telt niet mee.
    Een record waar de gegevens niets voor hebben, ontbreekt; zonder één record ontbreekt de kaart en de link in de balk.
  - **De telling:** de meeste in één seizoen is de eerste plaats van Clubtopscorer per seizoen (`clubTopScorersOf`), zodat de kaarten hetzelfde zeggen.
    Delen spelers een record, dan staan ze allemaal op de regel, één keer voor elk seizoen of elke wedstrijd.
  - **De leeftijd:** in jaren en dagen op de dag van de wedstrijd, uit een volledige geboortedatum (`listPersonBirthDates`).
    Een speler waarvan we alleen het jaar of de maand kennen, telt niet mee voor jongste en oudste.
    De pagina toont de leeftijd en nooit de geboortedatum, zoals bij de pagina van een speler.
  - **Het snelste doelpunt** telt alleen doelpunten met een minuut van 1 tot en met 90.
  - **De wedstrijd** is een link als ze een pagina heeft.
  - **De balk "Op deze pagina:"** heeft er een link bij, "Records", naar `#records`.
- **Waarom:** de records van onze spelers horen bij de erelijst van de pagina, en wat we uit doelpunten en geboortedatums kunnen weten, is genoeg.
  Records over wedstrijden, minuten, assists of kaarten per speler staan er niet, omdat we de opstellingen van 2007/08 tot en met 2025/26 missen (zie #1207).
- **Alternatieven:** een record voor de speler met de meeste wedstrijden (de opstellingen ontbreken); bij een gedeeld record alleen de eerste tonen; de geboortedatum tonen.
- **Later:** zie _Bijzondere doelpunten is gesplitst, zodat elke kaart bij een seizoen en bij alle seizoenen bestaat_ (2 december 2026): Records staat ook op Doelpunten van Spelers, op het witte vlak in de hoofdkolom na Doelpuntenmakers, en bij een seizoen zonder de meeste doelpunten in een seizoen.
  Bij alle seizoenen noemt elke regel ook het seizoen van de wedstrijd.
  Op `/spelers/cijfers/alle` blijft de kaart tot #1890 zoals ze was.
- **Later:** zie _Alles onder `/spelers/cijfers` vervalt, zonder omleiding_ (2 december 2026): de kaart staat op Doelpunten, voor een seizoen en voor alle seizoenen, niet meer op `/spelers/cijfers/alle` (#1885, #1890).
  Zie ook _Records van spelers: het getal groot, één regel per speler met de wedstrijd als link_ (8 december 2026): de regels met de uitslag, twee links en het seizoen achter de dag zijn vervangen.
