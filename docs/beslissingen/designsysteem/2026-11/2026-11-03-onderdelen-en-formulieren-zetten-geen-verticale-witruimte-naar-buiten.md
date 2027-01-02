# Onderdelen en formulieren zetten geen verticale witruimte naar buiten

- **Datum:** 3 november 2026
- **Besluit:** de onderdelen en de formulieren zetten geen verticale marge meer naar buiten, en de ruimte tussen hun eigen delen komt van `gap` (#655).
  Daarna wijst geen commentaar meer naar een issue.
  De ruimte tussen de delen van een onderdeel is een `gap` van het onderdeel zelf: `Match`, `DiscussionItem`, de tegel (`Tile`), de plek van een tabel met zijn legenda (`.hf-bar-place`), `DonutChart`, de editor en het formulier voor een link daarin, `Field`, `FieldGroup` en `RadioGroup`.
  Een optische correctie van 0,125 rem is een getal, ook als `gap`.
  `Field` zet het label, de hint en de fout in een blok van zichzelf, `hf-field-text`, met `gap` 0,125 rem, en het veld staat daaronder op `gap` klein.
  `RadioGroup` doet hetzelfde met de hint en de fout.
  Een `Form` met velden is een stroomcontainer, behalve een formulier van kaarten, dat een raster is: daar zou een marge bij de `gap` komen.
  Wat dichterbij of verder weg staat dan de stroom zegt, krijgt een hulpklasse: `FormChart` is een `hf-flow` met `hf-space-end-s` op de rij met letters en `hf-space-end-xs` op de toelichting, en een `CheckboxGroup` in een formulier met een knop krijgt `hf-space-end-s`.
  Vier marges blijven, elk met de reden bij de regel: de ruimte onder de `legend` van een fieldset (`FieldGroup`, `RadioGroup` en `CheckboxGroup`), omdat een `gap` de legenda niet bereikt; de marge van de open lijst van `Select`, omdat die lijst een popover buiten de stroom is; de ruimte onder de lijn van de navigatie in de header, omdat een `gap` ook tussen elke andere rij links zou komen; en de ruimte boven de links in de footer van `Page`, omdat een `gap` ook tussen de twee regels tekst zou komen.
  Een lijst met regels die elk een naam boven een `ShortMatch` hebben, is een raster met `gap` gemiddeld, in plaats van een marge boven elke naam.
  - **Later:** zie _Een naam bij een wedstrijd is een `dt` in een `dl`, met de `Match` in de `dd`_ (#1249): de naam staat sindsdien in een `dt`.
- **Waarom:** een onderdeel kent zijn omgeving niet.
  Zette het zelf een marge, dan hing de ruimte af van wat er toevallig naast stond, en moest de stroom die marge overschrijven.
  Met de `gap` van het onderdeel is de ruimte tussen zijn delen één plek, en wijst stylelint elke marge af die niet blijft.
- **Gevolg:** op de site verandert niets.
  We maten de plaats en de maat van elk element op 50 pagina's, in licht, op 390 en 900 pixels, voor en na de wijziging, op Wedstrijden, Statistieken, Tegenstanders en de schermen van het beheer.
  De meting vond één verschil, dat de wijziging zelf maakte: in het formulier van een concept in het beheer kreeg de eerste van twee knoppen naast elkaar de ruimte van de stroom.
  De eerste knop heeft nu `hf-space-end-0`, en de meting vindt daarna geen verschil meer.
  `DiscussionItem` houdt de 1 pixel die de titel in een regel tekst lager stond, als `padding-block-start` van het item.
  In de stories zijn er verschillen op een paar plekken, allemaal ruimte die weg is waar niets erboven of eronder staat: een los onderdeel heeft geen ruimte meer boven zich (`BarChart`, `Pagination`, `WikipediaCredit`), een formulier van kaarten heeft geen ruimte meer onder het laatste veld in een kaart, de rijen in de story Maten van knoppen en velden en in de story over gelijke hoogtes hadden de marge van het veld als ruimte tussen de rijen, een formulier met de editor heeft de ruimte van de stroom tussen de editor en de knop, en de `Honeypot` (die niemand ziet) is 4 pixels korter.
- **Alternatieven:** het label, de hint, de fout en het veld in één `gap` van 0,125 rem (het veld staat dan te dicht op het label).
  Een `grid` met `gap` op de fieldset en de legenda erin (de legenda is niet te bereiken met een `gap`).
  Een hulpklasse op elk veld in plaats van een stroom in het formulier (veel klassen, en een Builder vergeet ze).
  Een `Form` die altijd een stroom is (een formulier van kaarten is een raster, en de marges komen dan bij de `gap`).
- **Later:** zie _`WikipediaCredit` heet `SourcesDisclosure`_ (17 december 2026): `WikipediaCredit` heet nu `SourcesDisclosure`; de props en het gedrag zijn gelijk.
- **Later:** zie _Een formulier heeft een stap meer boven een veld en boven de knop onderaan_ (2 januari 2027): het veld staat de kleine stap onder zijn tekst, en een `CheckboxGroup` voor een knop heeft geen `hf-space-end-s` meer.
