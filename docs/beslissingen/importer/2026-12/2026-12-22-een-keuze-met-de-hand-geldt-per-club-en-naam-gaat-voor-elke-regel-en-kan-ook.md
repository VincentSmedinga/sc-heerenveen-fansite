# Een keuze met de hand geldt per club en naam, gaat voor elke regel en kan ook "niemand" zijn

- **Datum:** 22 december 2026
- **Besluit:** een keuze geldt voor een club en een naam, in alle wedstrijden, en gaat voor elke regel en voor de zoekactie op Wikipedia.
  Ze kan ook "niemand die we kennen" zijn en wordt apart bewaard, met wie haar maakte en wanneer (`opponent_person_choices`).
  De namen tellen als gelijk zonder op hoofdletters, accenten en leestekens te letten (`nameKey`).
- **Waarom:** dan overleeft ze een nieuwe import, en de redacteur hoeft niet elke wedstrijd langs.
- **Nadeel:** twee naamgenoten bij één club zijn niet uit elkaar te houden.
- **Alternatieven:** alleen de ene rij koppelen; de lijst `opponentPersonExceptions` in de code uitbreiden, die alleen koppelingen tegenhoudt.
- **Later:** sinds 22 december 2026 (#2391) heet die keuze op het scherm "Heeft geen profiel"; zie _Het scherm van de tegenstander spreekt van koppelen en van een profiel_ in `site/`.
