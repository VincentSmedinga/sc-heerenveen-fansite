# Een speler kies je uit de selectie van het seizoen, of je voegt hem toe

- **Datum:** 7 november 2026
- **Besluit:** elke speler van sc Heerenveen in het verslag kies je uit een lijst met de selectie van het seizoen van de wedstrijd (rugnummer en naam), met de keuze Andere speler met een veld voor de naam (#829).
  Het rugnummer van de selectie is de standaard, maar het verslag heeft zijn eigen rugnummer, want het kan voor deze wedstrijd anders zijn.
  Een speler van de tegenstander is altijd een naam met een rugnummer.
  - **Bij opslaan** krijgt een speler die niet in de selectie staat een rij in `players` met bron `verslag`, of de rij die er al was met die naam (zonder hoofdletters te vergelijken).
    Dezelfde speler twee keer in een verslag geeft een fout bij de tweede rij, ook als de ene gekozen is en de andere met de naam is getypt.
  - **Bij een doelpunt zonder speler uit de lijst** vul je zijn naam in bij Andere naam.
    Zo blijft het doelpunt van Wikipedia staan met zijn naam, en past het verslag bij de uitslag, ook voor de tegenstander als zijn kant niet af is.
  - **Het zoekwoord** van een nieuwe speler (`search_term`) is zijn naam zonder de eerste naam, zoals de importer het maakt, maar zonder zijn lijst met voorvoegsels.
- **Waarom:** de selectie van Wikipedia loopt soms achter, en een verslag mag daar niet op wachten.
- **Alternatieven:** alleen de selectie (een verslag wacht dan op Wikipedia); elke speler als losse naam (dan kan het verslag geen cijfers per speler geven).
- **Later:** zie _De bank kiest uit wie niet in de basis staat_ (7 november 2026): een speler staat in het verslag één keer, in de basis of op de bank, en de keuzelijst van elke plek houdt daar rekening mee.
- **Later:** zie _Een rugnummer mag ontbreken_ in `hosting-en-data/` (8 november 2026): een speler van de tegenstander is een naam, met of zonder rugnummer, en het rugnummer van een speler van ons mag leeg blijven zonder dat de selectie er een geeft.
- **Later:** zie _De selectie onthoudt één vorig rugnummer met de datum van de wissel_ (11 november 2026): het standaardnummer in de keuzelijst en bij het plakken hangt af van de dag van de wedstrijd.
- **Later:** zie _Een speler die de selectie heeft verlaten, staat niet meer in de keuzelijst Speler van het verslag_ (7 december 2026): een speler met `in_squad` uit staat niet meer in de keuzelijst, behalve in de rij die hem al heeft, en voor een oudere wedstrijd typ je zijn naam bij Andere speler.
- **Later:** zie _Een speler uit de selectie met een rugnummer krijgt in het verslag altijd dat nummer_ (7 december 2026): het verslag heeft geen eigen rugnummer meer voor een speler uit de selectie die op de dag van de wedstrijd een nummer heeft.
  Het veld Rugnummer staat alleen bij Andere speler, bij een speler zonder nummer en bij de tegenstander; de rest van deze beslissing geldt nog.
- **Later:** de opgeslagen bron `verslag` heet sinds 30 december 2026 `wedstrijdgegevens` (#2940).
  Zie _Ook opgeslagen waarden die niemand ziet, krijgen de nieuwe naam_.
