# De selectie onthoudt één vorig rugnummer met de datum van de wissel

- **Datum:** 11 november 2026
- **Besluit:** de regel van de selectie krijgt `previous_shirt_number` en `shirt_number_from`, beide leeg tenzij een redacteur ze invult, en alleen samen (migratie `0070_add_previous_shirt_number`, met een controle in de database) (#1076).
  - **Een wedstrijd voor die dag** gebruikt het vorige nummer en een wedstrijd op of na die dag het huidige.
    `readSquad` in `apps/site/src/beheer/match-reports.ts` zegt het nummer van de dag, en het formulier van een verslag, de keuzelijsten, het opslaan, het plakken en het live verslag gebruiken dat nummer.
  - **Het formulier van een speler** heeft "Vorig rugnummer" en "Nieuw nummer vanaf", elk met een eigen foutmelding.
    Verandert een redacteur het nummer van een speler die met zijn oude nummer in een opgeslagen opstelling van dat seizoen staat, dan zet het formulier het oude nummer in Vorig rugnummer en vraagt het om de dag bij Nieuw nummer vanaf.
  - **De importer** leest en schrijft de twee kolommen niet.
    Voegen we twee personen samen en vult de rij die blijft haar nummer van de andere rij, dan gaan het vorige nummer en de dag mee.
  - **De kaart Selectie** en de tabel Spelers in Beheer tonen het huidige nummer.
  - **De volgorde van de keuzelijst** is die van het nummer van de dag, met spelers zonder nummer achteraan en gelijke nummers op naam (Nederlandse volgorde).
- **Waarom:** een verslag dat na de wissel wordt geschreven, kreeg het nieuwe nummer zonder waarschuwing.
  Eén vorig nummer dekt de gevallen die we kennen, met twee kolommen en zonder dat andere code het nummer anders leest.
  Elke dag tussen twee wedstrijden werkt, en de dag blijft kloppen als een wedstrijd verschuift.
  Wikipedia kent de dag van een wissel niet.
- **Alternatieven:** de wissel als keuze van een wedstrijd; een tabel met perioden voor meer wissels per seizoen; een importer die zelf het oude nummer bewaart met de dag van de import.
- **Later:** vervangt "Het nummer van een wedstrijd staat in de opstelling, niet in een periode met een datum" uit het issue: er komt toch een begindatum, maar alleen voor één wissel per seizoen en alleen voor het standaardnummer.
- **Later:** zie _Een rugnummer dat vanaf het begin fout was, wordt ook in de opgeslagen opstellingen van het seizoen verbeterd_ (3 december 2026): het formulier vraagt nu eerst wat er met het nummer is gebeurd.
  Pas na de keuze "Het nummer veranderde tijdens het seizoen" zet het het oude nummer in Vorig rugnummer en vraagt het om de dag.
