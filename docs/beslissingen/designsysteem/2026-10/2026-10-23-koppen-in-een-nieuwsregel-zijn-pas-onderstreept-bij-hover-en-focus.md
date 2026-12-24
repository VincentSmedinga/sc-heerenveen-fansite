# Koppen in een nieuwsregel zijn pas onderstreept bij hover en focus

- **Datum:** 23 oktober 2026
- **Besluit:** de kop van een nieuwsregel is niet onderstreept.
  Onder de muis en met de focus van het toetsenbord krijgt hij de onderstreping.
  Andere links blijven altijd onderstreept.
- **Waarom:** een lijst met veel onderstreepte koppen is druk, en een kop staat op een eigen regel, zwaarder dan gewone tekst en in de kleur voor links, dus je herkent hem ook zonder streep.
  WCAG vraagt een onderstreping vooral voor een link in een zin (1.4.1).
  Met de onderstreping bij de focus krijgt wie het toetsenbord gebruikt hetzelfde teken als wie de muis gebruikt.
- **Hoe:** alleen de CSS van de nieuwsregel verandert (`news-item.css`), niet de basisstijl van links.
  De kop krijgt `text-decoration-line: none`, en bij `:hover` en `:focus-visible` weer `underline`, zoals het hoofdmenu in de header dat al doet.
  De lijn is 1,5 pixel dik (`1.5px`), onder de muis en bij de focus: dikker dan de lijn van een link die niet onder de muis staat (`0.0625em`, 1 pixel) en dunner dan die van `link.css` bij hover (`0.125em`, 2 pixels).
  Bij de focus staan de dikte en de afstand er ook, zodat die dezelfde lijn krijgt als hover.
  Een dikkere lijn dan de gewone past bij het gewicht van de kop.
  De lijn staat `0.1em` onder de tekst, dichter erbij dan bij andere links (`0.15em`).
  De lijn slaat de staarten van letters over, zoals de g en de p (`text-decoration-skip-ink: auto`).
  Safari doet dat alleen als in `fonts.css` de subset latin-ext vóór latin staat.
  Met eerst latin en dan latin-ext tekende Safari de lijn door de g en de p, ook met `text-decoration-skip-ink: auto`; Chrome en Firefox deden het wel goed.
  Daarom staat latin-ext nu voor latin, bij alle drie de paren (Truculenta, Atkinson en Atkinson cursief), zoals Fontsource ze ook ordent.
  Van twee lettertypebestanden die hetzelfde teken hebben, wint het laatste, en dat hoort latin te zijn.
  De kleuren veranderen niet: een bezochte kop houdt de kleur voor bezocht, en onder de muis krijgt hij de kleur voor hover.
  Bij de focus blijft de kleur zoals hij is.
  De focusrand blijft zichtbaar (2.4.7).
  Storybook toont hover, focus en bezocht met de add-on Pseudo States, in licht en donker.
- **Alternatieven:** alle koppen onderstreept laten, zoals nu.
  Of alleen bij hover, zonder de focus.
  Of alle links pas bij hover onderstrepen; dan is een link in een zin alleen aan de kleur te herkennen.
  Of een dunne lijn, zoals bij een link die niet onder de muis staat (`0.0625em`); dat was een tijd de opzet, maar het paste niet bij het gewicht van de kop.
  Of de lijn net zo dik als bij hover (`0.125em`, 2 pixels) en op de gewone afstand; dat was de opzet daarna, tot de proef met 1,5 pixel.
  Voor Safari: latin-ext weglaten; dan vallen de ligaturen Ĳ en ĳ en andere tekens terug op een ander lettertype.
  Of de lijn zo ver van de tekst zetten dat hij onder de staarten blijft; dan staat hij ver van de kop.
- **Later:** vervangt dat de kop van een nieuwsregel en de titel van een discussie in rust niet onderstreept zijn, en de lijn van 1,5 pixel die alleen zij hadden: zie _Links in de inhoud zijn onderstreept in rust en worden onder de muis altijd dikker_ (17 november 2026).
  Beide zijn nu onderstreept in rust, en onder de muis geldt voor elke link 1,5 pixel.
