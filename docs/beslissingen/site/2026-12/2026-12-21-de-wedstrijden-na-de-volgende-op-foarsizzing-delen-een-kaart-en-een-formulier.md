# De wedstrijden na de volgende op Foarsizzing delen één kaart en één formulier

- **Datum:** 21 december 2026
- **Besluit:** de wedstrijden na de volgende staan op één kaart met één formulier en één knop (#2326).
  De kaart heet "Voorspel alvast de wedstrijden daarna", of "Voorspel alvast de wedstrijd daarna" bij één wedstrijd.
  De intro is "Ga je op vakantie? Zo mis je geen ronde."
  De kaart "Voorspel de volgende wedstrijd" blijft zoals ze was.
- **Besluit:** de knop bewaart elke wedstrijd waarvan je iets invulde, elk apart gecontroleerd.
  Een wedstrijd waarvan alles leeg is, wordt overgeslagen en is geen fout; een half ingevulde wedstrijd is een fout bij zijn velden.
  Een wedstrijd die niet meer kan, laat de andere niet falen: de melding noemt per wedstrijd wat er bewaard is of niet kon.
  De server controleert voor elke wedstrijd los of het formulier open is (`openFormMatch`) en de aftrap, ook als het verzoek met de hand is gemaakt.
- **Besluit:** een veld heet in de kaart "Ruststand sc Heerenveen tegen FC Twente": `ScoreGrid` kreeg de optie `labelledBy`, die de tekst van een ander element aan de naam van elk veld toevoegt.
  De velden van de wedstrijden heten in het formulier `<wedstrijd>-<veld>`, zodat ze elkaar niet raken.
- **Waarom:** twee dezelfde kaarten met elk een eigen knop is dubbel werk voor wie beide wil voorspellen.
  Zonder de tegenstander in de naam klonken de velden van twee wedstrijden gelijk voor een schermlezer.
- **Alternatieven:** twee kaarten houden met één gedeelde knop (de knop staat ver van het tweede veld); de wedstrijd in een legenda alleen (een schermlezer leest de legenda niet bij elk veld voor).
- **Later:** sinds 1 januari 2027 is de kop per wedstrijd alleen voor een schermlezer en staat "Open tot …" op de regel van competitie en ronde, in beide kaarten; zie _"Open tot" staat rechts op de regel van competitie en ronde_ (#3037).
