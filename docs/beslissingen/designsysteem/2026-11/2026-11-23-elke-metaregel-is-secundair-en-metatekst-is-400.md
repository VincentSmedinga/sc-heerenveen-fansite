# Elke metaregel is secundair, en metatekst is 400

- **Datum:** 23 november 2026
- **Besluit:** `.hf-meta` (`Text appearance="meta"`) zet ook de secundaire kleur, `--hf-colour-text-secondary` (#1603).
  Een component dat de metagrootte met de secundaire kleur nabouwde, krijgt de klasse `hf-meta` en verliest zijn eigen regels voor kleur, grootte en gewicht.
  Een regel die donker moet blijven, heeft een reden in de code: de veldadviezen en de regel "Gegevens nog niet beschikbaar" (`hf-text-missing`) houden hun eigen kleur.
  - **Waarom:** de kleur stond op 25 plekken in componenten en ontbrak op ongeveer 155 plekken in de site.
    Het contrast is op elk vlak minstens 5,3:1 in licht en 8,4:1 in donker.
  - **Alternatieven:** alleen de componenten grijs laten en de site donker; elke plek per stuk beslissen; een grijs per vlak dat de kaart zelf zet (vier nieuwe tokens en elk paar opnieuw meten, voor een verschil dat nauwelijks te zien is); een doorzichtige kleur die meekleurt met wat erachter staat (het contrast hangt dan af van het vlak of de afbeelding eronder).
- **Metatekst is 400:** alleen een waarde binnen een metaregel heeft het naamgewicht, `--hf-name-font-weight`: het antwoord bij een term in `DescriptionList`, een `Tag`, het getal in een legenda, de uitslag in `MatchHeader` en de minuut in `MatchTimeline`.
  Wat daar 500 of 700 was zonder dat het een waarde is, is 400.
  - **Waarom:** er was geen regel, en 400, 500 en 700 stonden door elkaar.
    Een waarde moet naast de woorden eromheen te vinden zijn.
  - **Alternatieven:** alles 400, ook de waarden; het gewicht per component laten kiezen.
  - **Later:** zie _De minuut in het verloop is een gewoon getal: vet voor sc Heerenveen, grijs voor de tegenstander_ (8 december 2026): de minuut in `MatchTimeline` heeft niet meer het naamgewicht.
    Die van sc Heerenveen is vet (`--hf-figure-font-weight`), die van de tegenstander 400.
- **De regelhoogte:** een regel die metatekst is in alles behalve zijn naam, neemt de regelhoogte van meta over (zie _De regelhoogte van meta wordt 24/14_).
  Grafieken, het veld, de scorebalk, `MatchHeader`, `MatchSubstitutes`, `MatchTimeline`, `MarkRow`, een bedienelement en een tabelrij houden hun eigen regel, ook als ze de klasse `hf-meta` hebben voor kleur en grootte.
  - **Later:** vult _De regelhoogte van meta wordt 24/14_ aan voor `CareerTimeline` en `KeyFigures`, die de regelhoogte van lopende tekst hadden en nu die van meta hebben.
- **De kolom met het gemiddelde heet "Gem":** zonder punt.
  - **Waarom:** de meeste tabellen schrijven het zo, en de andere kolommen (W, D, V) hebben ook geen punt.
  - **Alternatieven:** "Gem." met punt.
- **`DataTable` heeft een prop `legend`:** de legenda staat onder de tabel in de stijl van `hf-bar-legend`, en de tabel noemt hem met `aria-describedby`, zodat een schermlezer hem bij de tabel hoort.
  Het getal in een legenda is vet, de rest niet.
  - **Waarom:** de vier gespecialiseerde tabellen tekenden hem zelf in grijs, en pagina's onder een `DataTable` zetten hem er zelf onder in donker.
  - **Alternatieven:** een los component `TableLegend`; de pagina's hem laten blijven bouwen.
- **Het blijft op de plekken waar het geen klasse kan krijgen:** `footer` en `figcaption` in `base/elements.css` zijn elementen zonder klasse, en houden hun eigen kleur, grootte en regelhoogte (dezelfde waarden als `.hf-meta`).
  De legenda van het veld, de streepjes van de scorebalk en de toelichting bij een gebeurtenis in `MatchTimeline` zijn deel van een grafiek of een vast raster en houden hun eigen kleur en grootte.
  `Tooltip` en `pull-to-refresh` hebben een eigen kleur op een eigen vlak.
- **Eén pull request:** het is één regel in CSS, mechanische vervangingen en één prop, en het hoeft maar één keer in licht en donker bekeken.
  - **Alternatieven:** splitsen in kleur en gewicht, en legenda's en kolomletters.
- **Later:** zie _Een omschrijving in `DescriptionList` heeft het gewone gewicht_: het antwoord bij een term heeft niet meer het naamgewicht.
  De andere waarden in dat lijstje houden het.
- **Later:** zie _De naam in een beschrijvingslijst heeft gewicht 500_: de naam van een paar in `DescriptionList` is nu 500 in plaats van 400.
  De andere metatekst blijft 400.
