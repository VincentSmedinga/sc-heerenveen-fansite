# Achttien spelers krijgen met de hand de linie die uit alle bronnen samen volgt

- **Datum:** 25 december 2026
- **Besluit:** zestien spelers worden aanvaller en twee worden verdediger, met de hand vastgelegd in `personLines` in `apps/importer/src/person-lines.ts` (#2569).
  Het oordeel volgt uit alle bronnen samen: onze selectielijsten, onze opstellingen, het archief van de Fansite, Wikipedia en voor één speler ook Transfermarkt.
  Het volgt niet alleen uit de basisplaatsen, zoals bij #1941.
- **Waarom:** bij de meesten noemt Wikidata een vleugelspeler `wing half`, en onze import maakt daar een middenvelder van.
  De andere bronnen zeggen iets anders.
  Sommige spelers hebben te weinig basisplaatsen om alleen daarop te oordelen.
  Een vaste lijst gaat met de deploy mee naar elke omgeving en geen import overschrijft haar.
- **Alternatieven:** alleen de regel van #1941, met meer dan de helft van minstens vijf basisplaatsen: dan blijven spelers met weinig basisplaatsen verkeerd staan.
  De linie in het beheer zetten: zie _De linie van een speler is een uitzondering op acceptatie als leidende omgeving_ in `site/`.
