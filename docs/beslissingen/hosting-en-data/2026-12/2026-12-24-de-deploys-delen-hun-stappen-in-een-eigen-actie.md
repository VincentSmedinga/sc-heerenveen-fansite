# De deploys van acceptatie en productie delen hun stappen in een eigen actie

- **Datum:** 24 december 2026
- **Besluit:** de gedeelde stappen staan in de samengestelde actie `.github/actions/deploy`.
  De controles van de geheimen, de paden en de tag staan in `scripts/deploy-guard.js`, met tests.
- **Waarom:** de geheimen en de omgeving blijven zo bij de taak van elke workflow.
  Een fout pad kan met `rsync --delete` acceptatie of het forum wissen, dus die controle hoort code met tests te zijn.
- **Alternatieven:** een herbruikbare workflow (`workflow_call`), die de geheimen van een omgeving anders doorgeeft; de stappen in beide workflows herhalen; de controle als shellregels in de YAML.
- **Later:** zie _Een deploy kopieert naar een aparte map en wisselt die in één opdracht om_: de controle van de paden beschermt ook de wissel.
- **Later:** sinds 1 januari 2027 controleert `scripts/deploy-guard.js` geen tag meer, maar de commit van `main` en de versie op de host (zie _De deploys van productie wachten allemaal en nemen de nieuwste commit_).
