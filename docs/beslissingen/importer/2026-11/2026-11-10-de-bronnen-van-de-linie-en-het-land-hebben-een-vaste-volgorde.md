# De bronnen van de linie en het land hebben een vaste volgorde

- **Datum:** 10 november 2026
- **Besluit:** de volgorde van de bronnen is voor de linie `manual`, `wikidata`, `old-site`, `squad`, en voor het land `manual`, `wikidata`, `list`, `old-site`, `squad` (#1052).
  Een sterkere bron vervangt een zwakkere bij de volgende run, en een zwakkere vervangt nooit een sterkere.
  `old-site` is nieuw in de lijst van bronnen van de linie (`line_source`).
- **Waarom:** een handmatige keuze of een uitspraak van Wikidata is gecontroleerder dan de tabel van de oude site, en die is weer directer dan een afleiding uit seizoensrijen.
  De vlag van de lijst is actueler dan een land uit 2007.
- **Eigen keuze bij het bouwen:** twee imports vullen de bronnen, elk zonder een verzoek erbij.
  - De import van de feeds (`refreshPersonCountries` en `refreshPersonLines`, in `packages/db/src/persons.ts`) vult bij elke run `wikidata`, `list` en `squad`.
    Het land van de selectie is het land dat het vaakst op de rijen van de persoon in `players` staat, en bij een gelijke stand dat van het laatste seizoen.
  - De import van de oude fansite vult `old-site`, in de stap `linie en land` (`apps/importer/src/old-site-person-facts.ts`).
    Een oude speler hoort bij een persoon via zijn rijen in `players`, van zijn seizoenen en zijn naam, zoals de stappen `doelpunten` en `opstellingen` ze vinden.
    Hebben die rijen geen persoon, of twee personen, dan slaat de stap de oude speler over en telt hem.
  - Elke stap kijkt alleen naar personen zonder waarde of met een zwakkere bron, en verbetert een waarde van zijn eigen bron als de bron verandert.
    Een tweede run verandert dus niets.
  - Een persoon die Wikidata voor het eerst leest, houdt de linie van de oude fansite als Wikidata geen positie noemt die we kennen.
  - De lijst van spelers geeft het land alleen aan de persoon met precies die titel, nooit op een naam.
    Een naamgenoot zonder artikel krijgt dus niets.
- **Alternatieven:** de oude fansite bovenaan (die kent geen dubbele nationaliteit en is van 2007); de bronnen elkaar laten tegenspreken in een lijst van afwijkingen (te veel werk voor een gat dat een mens snel zelf sluit).
- **Later:** sinds 16 november 2026 (#1289) heeft Wikidata drie stappen in plaats van één: eerst het land waarvoor iemand sport (`wikidata-sport`), dan het geboorteland (`wikidata-birth`) en dan de eerste nationaliteit (`wikidata`); zie _De import kiest het land van een speler uit drie antwoorden van Wikidata_.
