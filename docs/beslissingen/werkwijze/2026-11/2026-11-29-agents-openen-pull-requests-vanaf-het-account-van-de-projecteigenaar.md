# Agents openen pull requests vanaf het account van de projecteigenaar

- **Datum:** 29 november 2026
- **Besluit:** we stoppen met de GitHub-app.
  `main` vraagt geen goedkeuring meer, de verplichte controles blijven en niemand slaat ze over.
  Claude Code vraagt niet apart om toestemming voor het samenvoegen.
  Claude blijft de auteur van de commits.
- **Waarom:** Auto-fix werkt alleen op pull requests van het ingelogde account, agents kunnen dan ook het bord bijwerken, en de sleutel en het script van de app zijn niet meer nodig.
  Drie andere projecten werken al zo.
- **Nadeel:** niets houdt het samenvoegen door een agent technisch tegen; alleen de geschreven regel doet dat.
  GitHub stuurt geen melding voor een pull request van het eigen account.
- **Alternatieven:** de app houden, met de verplichte goedkeuring (geen Auto-fix).
  Zonder app, met een vraag om toestemming bij het samenvoegen (een onbewaakte reeks wacht dan steeds).
