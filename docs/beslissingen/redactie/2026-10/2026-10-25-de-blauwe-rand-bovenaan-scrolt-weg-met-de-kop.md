# De blauwe rand bovenaan scrolt weg met de kop

- **Datum:** 25 oktober 2026
- **Besluit:** in Safari op een iPhone of iPad haalt de site de strook bovenaan van de pagina zodra de kop uit beeld is, en zet hem terug als de kop terugkomt.
  Daarmee heeft de statusbalk dan weer de kleur van de pagina, met de zachte overgang naar de inhoud die Safari zelf tekent.
  Dat doet `watchTopEdge` (`apps/site/src/watchTopEdge.ts`, gestart door `TopEdge`, dat de lay-out zet): een `IntersectionObserver` op de kop met een bovenmarge van 8 pixels, de hoogte van de strook, die het attribuut `hidden` op de strook zet.
  In een app op het beginscherm blijft de strook staan, en zonder JavaScript of `IntersectionObserver` ook.
- **Waarom:** de projecteigenaar vond de blauwe rand na het scrollen mooi bovenaan, maar wilde dat hij met de pagina meeschuift: blauw bij de kop, en daarna de kleur van de pagina.
  Safari tekent de rand alleen blauw zolang er een vast element in die kleur bovenaan staat, dus meeschuiven kan alleen door dat element weg te halen.
  In de app op het beginscherm is de statusbalk doorzichtig met witte tekst, dus daar moet de strook blijven (zie _De pagina gebruikt het hele scherm en houdt de inhoud uit de uitsparing_).
  `hidden` en niet `display` via de stijl, zodat `refreshTopEdge` (dat `display` gebruikt voor Licht en Donker) de strook niet terugzet terwijl de kop weg is.
- **Alternatieven:** de strook altijd laten staan, zoals na de vorige beslissing; dan blijft er een blauwe balk bovenaan staan die bij niets hoort als de kop uit beeld is.
  De strook laten meeschuiven met `position: absolute` in plaats van `fixed`.
  Safari ziet dan waarschijnlijk geen vast element meer en neemt de kleur van de pagina, ook bovenaan, zodat het grijs met het verloop terugkomt.
  Een animatie op basis van de scrollpositie in CSS (`animation-timeline: scroll()`); of Safari de kleur van de strook tijdens zo'n animatie bijhoudt, weten we niet.
  Beide hebben we niet uitgeprobeerd.
- **Gecontroleerd en niet gecontroleerd:** in de iOS Simulator (iOS 27.0, iPhone 18 Pro) in Safari, in licht en donker: blauw bovenaan, de kleur van de pagina met de zachte overgang na het scrollen langs de kop, weer blauw als de kop terugkomt, en na Licht of Donker terwijl de strook weg was.
  Niet op een echte telefoon, niet in iOS 26 en niet in de app op het beginscherm.
- **Later:** dit vervalt: `watchTopEdge` en `TopEdge` zijn weg en de strook blijft altijd staan; zie _De statusbalk van Safari heeft altijd één van de twee blauwen, tot de modus wisselt_.
