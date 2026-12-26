# Spelers · Cijfers heeft de kaart Invallers die scoorden

- **Datum:** 14 november 2026
- **Besluit:** de zijkolom van `/spelers/cijfers` en `/spelers/cijfers/<seizoen>` heeft de zachte kaart "Invallers die scoorden", na Minuten en voor Bijzondere doelpunten (#1224, onderdeel van #1207).
  - **De telling:** een invaller is een speler van ons die niet in de basis stond; zijn doelpunt telt (zonder eigen doelpunten) als `substituteGoals` van `readPlayerReportStats`, naast `goals`.
    De kaart zet de spelers van de meeste naar de minste neer, de eerste vijf plaatsen, met gedeelde plekken, zoals Assists en Minuten (`rankedPlaces`, `RankingCard`).
    De kolom is `D doelpunten`.
  - **Waar:** de kaart staat alleen in een seizoen met verslagen die klaar zijn, zoals Assists en Minuten, en volgt de keuze van competitie.
    Op `/spelers/cijfers/alle` staat hij niet: de opstellingen kennen we maar van een deel van de seizoenen, dus een telling over alle seizoenen zou spelers overslaan.
  - **Geen invaller scoorde:** de kaart blijft staan met de zin "Nog geen invaller scoorde." en zonder knop voor een afbeelding.
    Zo zien bezoekers dat we het weten en dat het antwoord nul is.
  - **De balk "Op deze pagina:"** heeft er een link bij: "Invallers", naar `#invallers-die-scoorden`.
- **Waarom:** de gouden wissel: wie scoorde er nadat hij erin kwam?
  Dat weten we alleen uit de opstellingen en wissels.
- **Alternatieven:** de kaart weglaten als geen invaller scoorde (de kaart zou dan per competitie komen en gaan, terwijl Assists en Minuten blijven staan); een kolom in Alle spelers (die tabel is al breed, en `I` is het aantal keer dat een speler erin kwam).
- **Later:** sinds 1 december 2026 zegt de kaart van een afgelopen seizoen "In 2007/08 scoorde geen invaller." (#1835); zie _Elke tekst van een afgelopen seizoen noemt dat seizoen_ in `site/`.
- **Later:** zie _Spelers · Cijfers heeft de kaarten Negentig minuten, Starters en Finishers_ (2 december 2026): de zijkolom heeft er drie kaarten na deze bij, voor Bijzondere doelpunten.
- **Later:** zie _Alles onder `/spelers/cijfers` vervalt, zonder omleiding_ (2 december 2026): de kaart staat op Speeltijd (`/spelers/speeltijd/<seizoen>`), niet meer op `/spelers/cijfers` (#1885, #1890).
- **Later:** zie _Op de kaart Invallers die scoorden opent elke speler met de wedstrijden_ (13 december 2026, #2098): elke speler heeft een eigen rij die opent, en de zin boven de tabel telt de doelpunten.
- **Later:** zie _De kaarten Assists, Betrokken bij doelpunten, Invallers die scoorden en Minuten per doelpunt staan op Doelpunten, in twee gelijke kolommen_ (21 december 2026): de kaart staat op Doelpunten, in de rechterkolom naast Hattricks en Strafschoppen.
- **Later:** zie _De cijfers van spelers tellen elk verslag met onze elf basisspelers_ (25 december 2026): voor de cijfers van onze spelers telt elk verslag met onze elf basisspelers, ook als het niet af is.
- **Later:** zie _Een top 5 houdt een gelijke stand tot drie namen, en een grotere groep wordt een zin_ (25 december 2026, #2611): een grote gelijke stand aan de rand is een zin, en niet meer alle spelers die een plaats delen staan erin.
