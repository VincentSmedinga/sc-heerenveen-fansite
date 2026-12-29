# Een vierde deel in `match_edits` voor de gegevens van een wedstrijd

- **Datum:** 9 november 2026
- **Besluit:** `match_edits` krijgt een vierde markering, `facts_edited`, voor `attendance`, `referee`, `stadium` en `note`, met `reported_facts` voor wat Wikipedia de vorige keer zei, en `matchParts` krijgt `facts` (#969).
  Er komt nog geen algemene tabel.
  - Het formulier van een wedstrijd heeft vier velden met de grenzen van de database: toeschouwers (0 tot 150.000, alleen bij een gespeelde wedstrijd), scheidsrechter (100 tekens), stadion (150) en opmerking (255).
    Elk veld heeft zijn eigen fout.
  - `before_match` bewaart de vier waarden vóór de eerste invoer.
    "Invoer weghalen" zet ze terug, en de toeschouwers alleen bij een gespeelde wedstrijd.
  - De import van Wikipedia (`edited-matches.ts`) en de stap `matches` van de oude fansite laten een gemarkeerd deel staan.
    Ook een wedstrijd die ze op datum en club vinden (`findMatchByDate`, #968) vullen ze niet aan voor een gemarkeerd deel (`lockedFields`).
  - Een gegeven van Wikipedia dat verschilt, wordt een wachtende wijziging met het deel `facts`, zoals bij de andere delen.
    Wikipedia zegt niets over een gegeven dat het mist: alleen een gegeven dat Wikipedia wel heeft, kan verschillen.
    De markering verdwijnt als alle vier gelijk zijn.
  - Het logboek heeft één regel `match.edit` per invoer, met de waarden ervoor en erna.
- **Waarom:** het past in wat er is: de wachtende wijziging, het terugzetten en de logregel werken voor elk deel op dezelfde manier.
  Een verbeterde scheidsrechter of een toeschouwersaantal verdween bij de volgende import.
- **Alternatieven:** een algemene tabel met entiteit, veld en waarde (meer werk nu, en de import moet anders lezen; die komt pas als ook selecties of personen dat nodig hebben, zie #977).
- **Later:** zie _Een naam die Wikipedia alleen korter of voller schrijft, is geen afwijking_: een scheidsrechter wiens naam alleen korter of voller is, wordt geen wachtende wijziging.
- **Later:** zie _De gegevens van een wedstrijd heten wedstrijdgegevens, een link ernaar zegt wedstrijd en het deel van het formulier heet Details_.
  Het deel blijft hetzelfde en heet in Beheer "Details".
