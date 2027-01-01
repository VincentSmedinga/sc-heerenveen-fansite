# De poort gaat alleen uit met ACCESS_GATE=off, voor de tests

- **Datum:** 1 januari 2027
- **Besluit:** de poort staat aan als `SITE_ENV=acceptance`.
  De rooktest en de toegankelijkheidscontrole zetten haar uit met `ACCESS_GATE=off`.
- **Waarom:** die controles draaien de site als acceptatie en lezen veel pagina's.
  Met de schakelaar blijven ze toetsen wat ze toetsten, en een eigen test in de browser toetst de poort.
- **Nadeel:** wie `ACCESS_GATE=off` op de host zet, opent acceptatie.
- **Alternatieven:** elke controle laten inloggen (traag, en elke test hangt dan van het inloggen af); de controles met `SITE_ENV=local` draaien (dat verandert ook het adres van de site en de eisen aan de mail).
