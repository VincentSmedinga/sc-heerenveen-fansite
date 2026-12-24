# Een rugnummer dat vanaf het begin fout was, wordt ook in de opgeslagen opstellingen van het seizoen verbeterd

- **Datum:** 3 december 2026
- **Besluit:** een redacteur verandert het rugnummer van een speler die met zijn oude nummer in een opgeslagen opstelling van dat seizoen staat en geen vorig rugnummer heeft.
  Dan vraagt het formulier eerst "Wat is er met het rugnummer gebeurd?" en kiest de redacteur tussen twee keuzes (#1930).
  - **Het nummer veranderde tijdens het seizoen:** de route van _De selectie onthoudt één vorig rugnummer met de datum van de wissel_.
    Het formulier zet het oude nummer in Vorig rugnummer en vraagt om de dag, en de opgeslagen opstellingen houden het oude nummer.
  - **Het nummer was vanaf het begin fout:** in één transactie krijgen de speler en elke opgeslagen opstelling van hem in dat seizoen met het oude nummer het nieuwe nummer.
    De hint bij die keuze zegt hoeveel opstellingen dat zijn.
    Vorig rugnummer en Nieuw nummer vanaf blijven leeg; zijn ze ingevuld, dan geeft de groep een fout.
  - **Een ander nummer blijft:** een opstelling waarin hij een ander nummer heeft dan het oude, of geen nummer, verandert niet.
  - **Een botsing is een weigering:** heeft een andere regel van ons het nieuwe nummer in een van die wedstrijden, dan wordt niets opgeslagen.
    De fout bij de keuzes noemt elke wedstrijd met datum en tegenstander, en de naam van die speler.
  - **Alleen na de weigering:** de keuzes staan alleen op het formulier als de server ze vraagt, dus het gewone formulier heeft geen extra veld.
    Het zijn keuzerondjes in een `fieldset`, en ze werken zonder JavaScript.
  - **Het logboek** krijgt één regel `player.edit`, zoals "rugnummer: 7 → 17, verbeterd in 11 opstellingen".
  - **Geen migratie** en geen wijziging in de importer: het nummer van de redactie staat al in `editors_fields`.
- **Waarom:** een fout nummer heeft geen dag van een wissel, en de opgeslagen verslagen zijn dan net zo fout als de selectie.
  Met de hand elk verslag openen en opslaan kost een redacteur tot 14 verslagen per speler.
  Een botsing zelf oplossen zou een tweede speler veranderen zonder dat de redacteur het ziet.
- **Nadeel:** wie het nummer tijdens het seizoen zag veranderen, slaat een keer vaker op dan tot nu: eerst de keuze, dan de dag.
  Vult hij Vorig rugnummer en Nieuw nummer vanaf meteen in, dan is dat niet nodig.
- **Alternatieven:** een vinkje "Verbeter ook de opgeslagen opstellingen" dat altijd naast Rugnummer staat; bij een botsing de nummers van de twee spelers wisselen; ook opstellingen met een derde nummer overschrijven; elk verslag met de hand verbeteren.
  Of het oude nummer meteen in Vorig rugnummer zetten, zoals tot nu; dan moet een redacteur die "fout" kiest dat veld eerst zelf leegmaken.
