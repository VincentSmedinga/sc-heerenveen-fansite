# De kaart of de cel bepaalt de verticale witruimte tussen wat erin staat

- **Datum:** 2 november 2026
- **Besluit:** een element of onderdeel zet zelf geen verticale witruimte naar buiten (#653).
  De container bepaalt de ruimte tussen zijn directe kinderen: `Card`, `Page.Cell`, `Page.Intro`, `Article`, de inhoud van `Disclosure` en elk element met `hf-flow`.
  Dat is de stroom, in `utilities/flow.css`, in een eigen laag `hf.flow` tussen `hf.components` en `hf.utilities`.
  Elk kind krijgt ruimte onder zich volgens wat het is: groot onder een kop, onder een groot blok en voor een kop of een lijn, gemiddeld onder de rest, en geen onder het laatste kind.
  De grote blokken staan in één lijst in `flow.css`: `table`, `DataTable.Group`, `StandingsTable`, `TopScorersTable` en `RecordTable` met hun legenda, `BarChart`, `DonutChart` los en als groep, `FormChart`, `InputTable` en `Tile.Grid`.
  Een tabel met een legenda is met zijn legenda één blok: tussen de tabel en de legenda staat de gemiddelde ruimte, en onder de legenda de grote.
  De legenda blijft een alinea en wordt geen `caption` onderaan: een tabel heeft één `caption`, en die is de naam van de tabel, die een schermlezer bij elke tabel voorleest; de afkortingen zijn voor een schermlezer al voluit in de kolomkoppen.
  Eén exemplaar krijgt een andere ruimte met de hulpklasse `hf-space-end-0`, `-xs`, `-s`, `-m` of `-l`, in de laag `hf.utilities`, die altijd wint.
  De regels voor het eerste en het laatste kind in `card.css`, `page.css`, `article.css` en `disclosure.css` zijn weg, en de inhoud van `Disclosure` is een gewoon blok, geen raster met `gap`.
- **Waarom:** een onderdeel kent zijn omgeving niet.
  Zette het zelf een marge, dan ontstonden gaten van 0, zoals onder de legenda van de kaart Stand.
  Met één regel in de container komt de ruimte vanzelf goed, en is een uitzondering één klasse.
  De laag maakt de volgorde van de regels vast, los van hoe specifiek een selector is.
  De ruimte staat alleen onder een kind, dus een hulpklasse op het element erboven zet altijd de hele ruimte.
- **Hoe:** `ArticleCard` zet `hf-space-end-xs` op zijn titel en `Article` zet `hf-space-end-l` op de regel met de auteur en de datum, zodat die twee de ruimte houden die ze hadden.
  `utilities/flow-css.test.ts` faalt als een kop, een groot blok uit de lijst, het kind voor een kop of het laatste kind een andere ruimte krijgt, als de tekst van een artikel geen extra grote ruimte voor een kop heeft, of als de hulpklassen niet in de laatste laag staan.
- **Alternatieven:** alleen hulpklassen op elk exemplaar (veel klassen, en een Builder vergeet ze).
  Ruimte boven elk kind, met `* + *` (dan werkt een klasse op het element erboven niet).
  Een flex-kolom met `gap` (één maat voor elke twee buren).
  Een klasse op elk groot blok in plaats van een lijst in `flow.css` (de regels staan dan niet meer op één plek).
  De legenda als `caption` onderaan de tabel, met `caption-side: bottom` (de legenda wordt dan de naam van de tabel).
  De gemiddelde ruimte onder een tabel met een legenda, zoals het issue eerst zei (de projecteigenaar koos op 2 november 2026 voor de tabel en de legenda als één blok).
  De grote ruimte onder de schakelaar boven de stand, zoals `segmented-control.css` zette (die regel is weg; de schakelaar krijgt de gemiddelde ruimte van de stroom).
- **Later:** zie _Tussen twee kaarten staat overal de extra grote ruimte, onder en naast elkaar_ (29 december 2026): een kaart met een kaart eronder krijgt de extra grote ruimte; de rest van de stroom blijft gelden.
