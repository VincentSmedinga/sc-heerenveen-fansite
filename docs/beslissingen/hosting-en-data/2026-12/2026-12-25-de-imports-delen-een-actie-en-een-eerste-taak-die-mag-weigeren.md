# De vijf imports delen een actie, en een eerste taak zonder omgeving mag weigeren

- **Datum:** 25 december 2026
- **Besluit:** de stappen van de vijf importworkflows staan in de samengestelde actie `.github/actions/import`.
  Vóór die stappen draait de herbruikbare workflow `import-guard.yml`, zonder omgeving en zonder geheimen (#2146).
  - Voor productie eist hij een release-tag op `main`, met dezelfde controle als de deploy (`scripts/deploy-guard.js`).
  - De workflows hebben een vaste keuze `environment`, met `acceptatie` als standaard.
- **Waarom:** GitHub weigert een branch voor de omgeving `productie` al vóór de eerste stap, met een melding die niet zegt wat je moet doen.
  Alleen een taak zonder omgeving kan dat zelf zeggen.
  De geheimen blijven zo bij de taak van elke workflow, zoals bij de deploys.
- **Nadeel:** elke workflow geeft vijf geheimen door en heeft twee taken.
- **Alternatieven:** alles in een herbruikbare workflow, die de geheimen van een omgeving anders doorgeeft; één workflow met een keuze voor de import, wat de vijf namen in _Actions_ kost; de controle in de actie zelf, die dan pas na de weigering van GitHub zou draaien.
- **Later:** sinds 1 januari 2027 eist de eerste taak voor productie `main` in plaats van een release-tag (zie _Een import op productie wacht in een eigen omgeving op goedkeuring_).
