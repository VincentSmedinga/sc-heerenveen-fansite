# Beslissingen

Per beslissing een kort blok: datum, besluit, waarom en welke alternatieven we hebben overwogen.
Een beslissing die een langer betoog nodig heeft, krijgt een eigen bestand.
Iets wat _voorlopig_ heet, staat nog open; dat besluit volgt.

Het staat in een bestand per onderdeel, zodat je alleen leest wat je nodig hebt:

- [Project](project.md): de basis van het project en de keuzes die overal gelden (8 beslissingen)
- [Werkwijze](werkwijze.md): rollen, reviews, CI, releases en afspraken voor agents (67 beslissingen)
- [Hosting en data](hosting-en-data.md): de hosting, de database en de adressen (112 beslissingen)
- [Werkruimte](werkruimte.md): de opzet van de repository, het gereedschap en de controles (21 beslissingen)
- [Designsysteem](designsysteem.md): de componenten, de tokens en Storybook (121 beslissingen)
- [Site](site.md): de pagina's van de site en het beheer (130 beslissingen)
- [Importer](importer.md): de bronnen, de fetcher, het filter en de wedstrijdgegevens (202 beslissingen)
- [Redactie](redactie.md): wat bezoekers lezen en zien, en de regels voor bronnen (153 beslissingen)

Een titel vind je met `git grep -n '^## <titel>' docs/beslissingen/`.

## Wanneer is het een beslissing?

- Een echte keuze tussen alternatieven, of een vraag die open was en nu dicht is: ja.
- Een kleine aanpassing van het ontwerp, een tussenresultaat, een herstelde fout, een nieuwe naam zonder reden of iets wat de code al zegt: nee.
- Wat nog open is, staat in het issue, of in de tekst als _voorlopig_, nooit als beslissing.
- De beslissingen van een specificatie staan in het issue, onder "Beslissingen".
  De Builder zet ze in het bestand, samen met zijn eigen.
  Een beslissing die bij geen enkel issue hoort, krijgt een eigen kleine pull request, met een akkoord van de projecteigenaar.

## Het vaste formaat

Zet een beslissing aan het eind van het bestand van haar onderdeel.
Een bestand loopt ongeveer op datum, het nieuwste onderaan; een beslissing over een onderwerp mag naast de oudere over dat onderwerp staan.
Lees eerst de beslissingen eromheen, en elke oudere beslissing die ze raakt.

```markdown
## <Titel: de beslissing als bewering>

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

- Zet bij de **oude** beslissing een regel: `- **Later:** zie _<titel van de nieuwe beslissing>_.`
  Zeg in dezelfde regel wat blijft gelden, als er iets blijft.
- Laat de oude tekst staan: dat is de geschiedenis.
  Een naam die veranderde, blijft in de oudere beslissingen en in `CHANGELOG.md`.
- Zoek daarna met `git grep` naar de oude woorden in `docs/`, de READMEs, MDX en stories, en werk bij wat het oude nog zegt.
