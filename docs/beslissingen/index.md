# Beslissingen

Per beslissing een kort blok: datum, besluit, waarom en welke alternatieven we hebben overwogen.
Iets wat _voorlopig_ heet, staat nog open; dat besluit volgt.

## Waar het staat

Elke beslissing staat in een eigen bestand: `docs/beslissingen/<onderdeel>/<jaar>-<maand>/<datum>-<titel>.md`, zoals `site/2026-12/2026-12-24-<titel-in-het-kort>.md`.

- De datum is die van de beslissing, als `2026-12-24`, en de map van de maand volgt die datum.
- De titel staat in kleine letters met streepjes, zonder accenten, en is ingekort tot ongeveer 80 tekens.
- Er is geen volgnummer en geen lijst van beslissingen, zodat een pull request alleen nieuwe bestanden toevoegt.

De onderdelen:

- [`project/`](project/): de basis van het project en de keuzes die overal gelden
- [`werkwijze/`](werkwijze/): rollen, reviews, CI, releases en afspraken voor agents
- [`hosting-en-data/`](hosting-en-data/): de hosting, de database en de adressen
- [`werkruimte/`](werkruimte/): de opzet van de repository, het gereedschap en de controles
- [`designsysteem/`](designsysteem/): de componenten, de tokens en Storybook
- [`site/`](site/): de pagina's van de site en het beheer
- [`importer/`](importer/): de bronnen, de fetcher, het filter en de wedstrijdgegevens
- [`redactie/`](redactie/): wat bezoekers lezen en zien, en de regels voor bronnen

## Zoeken

Zoek de beslissingen over je onderwerp en lees die; je hoeft geen hele map te lezen.

```sh
git grep -i <woord> -- docs/beslissingen/site/
git grep '^# ' -- docs/beslissingen/site/
```

De eerste opdracht zoekt in de tekst, de tweede toont alle titels van een onderdeel.

## Wanneer is het een beslissing?

- Een echte keuze tussen alternatieven, of een vraag die open was en nu dicht is: ja.
- Een kleine aanpassing van het ontwerp, een tussenresultaat, een herstelde fout, een nieuwe naam zonder reden of iets wat de code al zegt: nee.
- Wat nog open is, staat in het issue, of in de tekst als _voorlopig_, nooit als beslissing.
- De beslissingen van een specificatie staan in het issue, onder "Beslissingen".
  De Builder zet elke beslissing in een eigen bestand, net als zijn eigen beslissingen.
  Een beslissing die bij geen enkel issue hoort, krijgt een eigen kleine pull request, met een akkoord van de projecteigenaar.

## Het vaste formaat

Zet een nieuwe beslissing in een nieuw bestand, in de map van haar onderdeel en haar maand.
Lees eerst elke oudere beslissing die ze raakt.

```markdown
# <Titel: de beslissing als bewering>

- **Datum:** 26 oktober 2026
- **Besluit:** wat we doen, in een zin of twee.
  Details als lijst, elk punt op een eigen regel.
- **Waarom:** de reden, met getallen of namen als die er zijn.
- **Nadeel:** (mag weg) wat het ons kost.
- **Gevolg:** (mag weg) wat er voor anderen verandert.
- **Alternatieven:** wat we overwogen, en waarom niet.
```

- De titel zegt wat we besloten ("We nemen ESPN NL, met het filter `club`"), niet wat het onderwerp is.
- De datum is de dag van de beslissing, als "26 oktober 2026".
- _Waarom_ en _Alternatieven_ staan er altijd.
- In het Nederlands, zoals _Nederlands schrijven_ in `CONTRIBUTING.md` zegt, met één zin per regel.

## Een beslissing die een oudere vervangt

- Zet bij de **oude** beslissing, in haar eigen bestand, een regel: `- **Later:** zie _<titel van de nieuwe beslissing>_.`
  Zeg in dezelfde regel wat blijft gelden, als er iets blijft.
- Zet die regel onderaan de oude beslissing: na _Alternatieven_ en na eerdere regels **Later**.
  Zet hem nooit midden in een lijst.
- Laat de oude tekst staan: dat is de geschiedenis.
  Een naam die veranderde, blijft in de oudere beslissingen en in `CHANGELOG.md`.
- Zoek daarna met `git grep` naar de oude woorden in `docs/`, de READMEs, MDX en stories, en werk bij wat het oude nog zegt.
