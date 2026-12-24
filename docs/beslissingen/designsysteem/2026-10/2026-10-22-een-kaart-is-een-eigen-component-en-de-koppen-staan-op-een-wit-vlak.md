# Een kaart is een eigen component, en de koppen staan op een wit vlak

- **Datum:** 22 oktober 2026
- **Besluit:** `Card` maakt een kaart op een van de vier vlakken: `default`, `strong`, `soft` of `warm`.
  Hij heeft een rand van 1 pixel, ronde hoeken van 0,5 rem en binnenruimte, maar geen marge, en is standaard een `section`.
  In een kolom is elke kaart een eigen cel.
  Op de homepage en op Onze bronnen staan de blokken op het witte vlak.
- **Hoe:** `surface` kiest het vlak uit een vaste lijst, en `as` het element: `section`, `div`, `article` of `aside`.
  De achtergrond en de rand komen uit de tokens van het vlak, dus ze volgen het thema.
  Het tonale vlak heet daarbij voortaan het sterke vlak, `strong`; zie hieronder.
  De binnenruimte is 1,5 rem boven en onder en 1,75 rem opzij, zoals op de artboards (24 en 28 pixels), en 1 rem en 1,25 rem op een scherm smaller dan 40 rem.
  Het eerste en het laatste kind in een kaart hebben geen marge naar buiten, zoals in een `Page.Cell`.
  Een `section` krijgt de naam van haar kop met `aria-labelledby`: de pagina geeft de kaart die verwijzing en de kop een `id`.
  Het component doet dat niet zelf, want de kop is een kind dat het component niet kent.
- **De naam `strong`:** de tokens `background-surface-tonal` en `border-surface-tonal` heten nu `background-surface-strong` en `border-surface-strong`.
  `tonal` komt uit Material Design en zegt niets over hoe het vlak eruitziet.
  `strong` hoort bij `soft`: het duidelijke blauw naast het zachte blauw, in licht en in donker.
  In het Nederlands is het het sterke vlak.
  De projecteigenaar koos de naam.
- **Waarom:** op de artboards staat elk blok als kaart op het zandgrijze vlak van de pagina, en dat geeft de pagina rust en richting.
  Het witte vlak laat de koppen het best uitkomen; het sterke vlak houden we voor het officiële clubnieuws (#16).
  Omdat `Page.Body` de ruimte tussen de cellen regelt, heeft een kaart geen marge, en past ze overal.
  In de hoofdkolom van 48 rem maakt de binnenruimte de regels in een kaart wat korter.
- **Alternatieven:** een cel met een uiterlijk als kaart; dan is elke kaart een cel, en kan een kaart nergens anders staan.
  Of meer kaarten in één cel, met de ruimte in de kaart.
  Of het sterke vlak voor het blok op de homepage.
  Of nu al tokens voor ruimte (#19).
  Of een andere naam dan `strong` voor het tonale vlak: `blue` lijkt te veel op `soft`, `tinted` is ook waar voor `soft` en `warm`, `accent` is al de rode tekstkleur en `highlight` is al een achtergrond met dezelfde waarden.
- **Later:** zie _Ruimte komt uit vijf stappen, met gemiddeld als vaste keuze_ (31 oktober 2026): de binnenruimte van een kaart is 1 rem rondom op een smal scherm en 1,5 rem rondom op een breed scherm, en de ruimte voor het pijltje van een kop volgt de binnenruimte.
  Het was 1 en 1,25 rem, en 1,5 en 1,75 rem.
- **Later:** sinds 25 november 2026 is de pagina in licht niet meer zandgrijs maar grijs-50; zie _De lichte pagina krijgt grijs-50 als achtergrond_.
