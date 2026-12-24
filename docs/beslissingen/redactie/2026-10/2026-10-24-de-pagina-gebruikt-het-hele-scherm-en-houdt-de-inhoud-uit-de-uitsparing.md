# De pagina gebruikt het hele scherm en houdt de inhoud uit de uitsparing

- **Datum:** 24 oktober 2026
- **Besluit:** de pagina zet `viewport-fit=cover` aan, en elke zijmarge van de header, de body en de footer is het grootste van de maat die er nu staat en de inset van het apparaat (`max()` met `env(safe-area-inset-…, 0px)`).
  De header krijgt bovenin minstens de inset bovenin en de footer onderin minstens de inset onderin.
  Daarmee lopen de header en de footer onder de uitsparingen door in een effen kleur, terwijl tekst en knoppen er naast staan.
  Op een iPhone op het beginscherm is de statusbalk doorzichtig (`black-translucent`), zodat de header eronder doorloopt.
  Een vaste strook in de kleur van de header, zo hoog als de inset bovenin, houdt de statusbalk donkerblauw als de pagina scrolt (de projecteigenaar wilde de statusbalk ook donkerblauw).
  De strook neemt geen aanraking aan, en `scroll-padding-block-start` op het html-element houdt een element met focus uit de strook (WCAG 2.4.11).
  Zonder inset heeft de strook geen hoogte, dus er is dan geen.
- **Waarom:** met een standaardpagina laat de browser een balk in de kleur van de pagina over bij een uitsparing, en dat ziet er onaf uit naast een header van rand tot rand.
  Bij `black-translucent` is de tekst van de statusbalk wit, en de header is in licht en donker donkerblauw, dus de tekst blijft leesbaar.
  Met alleen een doorzichtige statusbalk is hij alleen donkerblauw zolang de header erachter staat; scrolt de pagina, dan schuift lichte inhoud onder de witte tekst van de statusbalk.
  De waarden hebben een terugvalwaarde van 0, dus op schermen zonder uitsparing verandert er niets.
- **Alternatieven:** de pagina laten zoals hij is: een balk in de kleur van de pagina naast de header.
  Of de statusbalk op de standaardstijl laten (`default`); dan blijft de statusbalk een eigen balk boven de header.
  Of een afbeelding of een verloop achter de uitsparing; dat is meer werk en meer om te onderhouden dan een effen kleur.
  Of de strook weglaten; dan wisselt de statusbalk bij scrollen van kleur, en schuift lichte inhoud onder de witte tekst ervan.
- **Later:** de strook is nu een echt element en in Safari op een iPhone minstens 8 pixels hoog, en niet langer een pseudo-element zonder hoogte; zie _De rand bovenaan in Safari heeft de kleur van de kop, door een echte strook van minstens 8 pixels_.
- **Gecontroleerd en niet gecontroleerd:** in de iOS Simulator, in Safari, in staande en liggende stand.
  De statusbalk van een app op het beginscherm en de strook eronder laat de simulator niet zien, want Safari heeft bovenin geen inset; de projecteigenaar kijkt dat na op een echte telefoon.
