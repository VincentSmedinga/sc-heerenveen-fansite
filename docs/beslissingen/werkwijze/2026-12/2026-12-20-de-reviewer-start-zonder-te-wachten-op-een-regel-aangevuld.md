# De reviewer start zonder te wachten op een regel "Aangevuld"

- **Datum:** 20 december 2026
- **Besluit:** de Builder noemt elk verschil met het issue in de pull request en start de reviewer direct (#2247).
  - Elk verschil staat met de reden onder _Verschil met het issue_, en de Builder stuurt de Coordinator de lijst in één bericht.
  - De reviewer noemt zo'n verschil onder _Open punten_; het is geen bevinding.
    Een verschil dat er niet staat, blijft een bevinding.
  - Een fout in toegankelijkheid, redactie, code of beveiliging blijft een bevinding, ook als de beschrijving het verschil noemt.
  - Een verschil dat de projecteigenaar zelf vraagt, krijgt nog wel vóór de review een regel "Aangevuld".
  - Het profiel in `AGENTS.md` heeft de regel `Differences from the issue`, zodat de plugin `roles` hetzelfde doet.
- **Waarom:** het wachten kostte op 20 december 2026 bij twee pull requests 39 en 7 minuten.
  De projecteigenaar keurt zo'n verschil bijna altijd goed.
- **Alternatieven:** de regel "Aangevuld" zo vroeg mogelijk vragen; dan wacht de Builder nog steeds.
