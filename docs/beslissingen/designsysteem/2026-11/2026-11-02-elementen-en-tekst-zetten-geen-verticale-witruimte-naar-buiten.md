# Elementen en tekst zetten geen verticale witruimte naar buiten

- **Datum:** 2 november 2026
- **Besluit:** de basisstijlen en de tekst zetten geen verticale marge meer naar buiten (#654).
  Het gaat om `p`, `ul`, `ol`, `dl`, `blockquote`, `pre`, `figure`, `hr`, `fieldset`, `table` en de koppen `h1` tot en met `h6`.
  De ruimte tussen twee buren komt van de stroom (zie _De kaart of de cel bepaalt de verticale witruimte tussen wat erin staat_).
  De ruimte tussen de delen van een element komt van `gap`: een citaat en een ruime lijst zijn een raster met `gap` gemiddeld, en een figuur een raster met `gap` klein tussen zijn inhoud en zijn onderschrift.
  Twee marges blijven, elk met een reden bij de regel: het onderschrift (`caption`) van een tabel, omdat een `gap` een onderdeel van de tabel zelf niet bereikt, en de beschrijving (`dd`) van een lijst met beschrijvingen, omdat een `gap` geen ruimte tussen een beschrijving en de volgende term kan zetten zonder er ruimte tussen een term en zijn beschrijving bij te zetten.
  Een onderdeel dat zelf geen stroomcontainer is, krijgt de klasse `hf-flow` of een `gap`: `ErrorSummary` en de tekst in `RichTextEditor` de klasse, en `InputTable` een `gap`.
  Een story zonder container zet zijn voorbeeld in een element met `hf-flow`.
- **Waarom:** een element kent zijn omgeving niet.
  Zette een alinea of een kop zelf een marge, dan hing de ruimte af van wat er toevallig naast stond, en moest de stroom die marge overschrijven.
  Na deze omzetting is de stroom de enige plek, en stylelint bewaakt dat.
- **Niet gedaan:** de marge van `input`, `select` en `textarea` in `base/forms.css` blijft.
  Ze delen één regel, en de ruimte onder een veld hoort bij `Field`, het onderdeel dat #655 omzet.
- **Gevolg:** op de site verandert niets, op één plek na: op de pagina Artikelen van het beheer staat onder de lijst in de kaart 12 pixels minder ruimte, omdat de marge van de laatste alinea in het laatste item niet meer onder de lijst uitsteekt.
  In de stories staat onder het laatste element van een voorbeeld geen ruimte meer.
  Een scheidingslijn in een kaart of een cel heeft de grote ruimte aan weerskanten, zoals de stroom al zei, en niet de extra grote.
  Een figuur met een citaat heeft de kleine ruimte tussen het citaat en het onderschrift, in plaats van de gemiddelde.
- **Alternatieven:** de basiselementen een eigen `margin-block: 0` in elke kaart laten zetten (dan moet elk onderdeel het kennen).
  `hf-flow` op `body` of op elk onderdeel zetten (de stroom hoort bij een container die weet wat er in staat).
  Een `dd` zonder marge, met een wrapper om elke term en beschrijving (de HTML wordt omslachtiger voor een lijst die de site niet gebruikt).
- **Later:** zie _Onderdelen en formulieren zetten geen verticale witruimte naar buiten_ (3 november 2026).
  De marge van `input`, `select` en `textarea` in `base/forms.css` is weg; de ruimte onder een veld komt van het formulier of de groep, en de ruimte boven het veld van de `gap` van `Field`.
- **Later:** zie _Tussen twee kaarten staat overal de extra grote ruimte, onder en naast elkaar_ (29 december 2026): een ruime lijst met kaarten buiten een kaart heeft de extra grote ruimte.
