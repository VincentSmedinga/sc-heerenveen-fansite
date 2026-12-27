# Meer van 2026/27 telt alle wedstrijden, zegt wat ze mist en laat een thema zonder gegevens weg

- **Datum:** 2 december 2026
- **Besluit:** de kaart Meer van 2026/27 staat zacht in de zijkolom van `/spelers` en van elk seizoen, direct na "In het kort", voor de Uitblinker en de vier korte kaarten (#1891).
  Ze heet "Meer van 2025/26" in een ander seizoen dan het lopende, en heeft geen anker.
  - **Eén feit per thema, met een link die zegt waar hij heen gaat:** "11 spelers scoorden, Naam 7 keer" met "Naar Doelpunten 2026/27", "De meeste minuten: Naam, 1.350" met "Naar Speeltijd 2026/27", en "Dit seizoen: 14 van 29 spelers buitenlands" met "Naar Historie".
    Delen twee spelers de eerste plek, dan staan beide namen erbij ("Naam en Naam 7 keer"), elk een link waar de speler een pagina heeft.
    Delen drie of meer spelers die plek, dan staan er geen namen maar een aantal, zoals op de korte kaarten: "11 spelers scoorden, 3 van hen 7 keer", en bij Speeltijd "De meeste minuten: 4 spelers, 210".
  - **De feiten komen uit dezelfde berekeningen als de kaarten op de pagina van het thema:** `topScorersOf` en `scorersByPlace` voor de doelpunten en `rankedPlaces` voor de minuten.
    Een test leest de kaart naast de pagina's Doelpunten en Speeltijd voor het lopende seizoen, voor een seizoen met één verslag en voor een seizoen zonder verslag.
  - **Alle wedstrijden, en wat we missen:** een feit telt elke wedstrijd van het seizoen, ook als de pagina van het thema een competitie laat kiezen.
    De regel onderaan de kaart zegt dat ("Alle wedstrijden van het seizoen."), en volgt het hoofdstuk Redactie: een beperking staat in de regel over de gegevens aan het eind, nooit onder de kop.
    Kennen we de doelpuntenmakers of de minuten van maar een deel van de wedstrijden, dan staat daar ook de zin die zegt hoeveel we missen ("Van 28 van de 35 wedstrijden kennen we de minuten niet.").
  - **Een thema zonder gegevens staat er niet:** Doelpunten ontbreekt voor een seizoen zonder doelpunt, Speeltijd voor een seizoen zonder verslag dat klaar is, en Historie voor een selectie die waarschijnlijk niet compleet is (het niveau van `squad_completeness` is niet `bijna` of `compleet`, dezelfde grens als de gearceerde staven van Herkomst door de jaren, #1896).
    Heeft geen thema een feit, dan is er geen kaart.
  - **Buitenlands:** een speler van de selectie is buitenlands als `persons.country` iets anders is dan `NL`.
    Een speler zonder land telt in geen van beide getallen.
    Het is dezelfde regel als in Doelpunten per land, en #1896 gebruikt de functie die hier staat (`foreignPlayersOf`).
- **Waarom:** de kaart wijst de weg naar de drie pagina's, en een thema zonder gegevens zou een link zonder inhoud zijn.
  Een feit dat afwijkt van de kaart op de themapagina, omdat het een andere wedstrijdenkeuze telt of andere wedstrijden mist, zou de bezoeker twee getallen geven, dus de kaart zegt zelf wat ze telt.
- **Alternatieven:** de kaart na de Uitblinker, zodat de Uitblinker bovenaan blijft als er geen "In het kort" is; een feit per competitie; de feiten van een seizoen met een deel van de verslagen weglaten.
- **Later:** zie _Een feit over minuten of assists staat er pas als de helft van de wedstrijden een verslag heeft_ (5 december 2026).
  Speeltijd staat er niet meer zodra één verslag klaar is, maar pas als minstens de helft van de gespeelde wedstrijden een verslag heeft.
  De rest blijft gelden.
- **Later:** de onderdelen van Fans heten nu Foarsizzing (was Prognose), Útblinker (was Uitblinker), Fankwis (was Fantest) en Fan ’e tribune (was Van de tribune); zie _De onderdelen van Fans hebben Friese namen: Foarsizzing, Útblinker, Fjouwer, Fankwis en Fan ’e tribune_ en _De adressen van de onderdelen van Fans volgen hun Friese namen_.
- **Later:** zie _De cijfers van spelers tellen elk verslag met onze elf basisspelers_ (25 december 2026): voor de cijfers van onze spelers telt elk verslag met onze elf basisspelers, ook als het niet af is.
- **Later:** zie _Spelers en de pagina van een seizoen hebben geen kaart Meer van meer_.
- **Later:** zie _Selecties zet Nederlandse en buitenlandse spelers niet tegenover elkaar_ in `redactie/`.
