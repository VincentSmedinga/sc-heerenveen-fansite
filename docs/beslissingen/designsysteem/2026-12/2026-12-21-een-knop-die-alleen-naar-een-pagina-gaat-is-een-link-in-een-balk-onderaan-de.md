# Een knop die alleen naar een pagina gaat, is een link in een balk onderaan de kaart

- **Datum:** 21 december 2026
- **Besluit:** een stap die alleen naar een andere pagina gaat, is een link in een balk onderaan de kaart, `Card.Strip` (#2314).
  Een link ziet er nooit uit als een knop, en `Button` krijgt geen `href` (#1992).
  - **De balk:** een volle balk onderaan de kaart, tot aan de randen, met de tint 50 van de kleur als vulling en een lijn van 1 pixel erboven in tint 200.
    Hij is ongeveer 44 pixels hoog: 10 pixels boven en onder een link van 24 pixels.
    Alleen de tekst is de link, niet de balk, in gewoon gewicht en onderstreept, met de pijl direct achter de tekst.
    Twee links staan naast elkaar met 40 pixels ertussen; past de tweede niet, dan staat hij eronder met 6 pixels ertussen.
  - **De plek:** de balk is het laatste kind van de kaart.
    De kaart wordt een kolom waarin het deel boven de balk de ruimte neemt, dus de balk staat onderaan als de kaarten van een rij niet even hoog zijn, zonder marge.
    De kaart heeft geen opvulling onder de balk.
  - **De kleur:** `tone` is `game` (de standaard: de kleur van het spel van de kaart, en blauw buiten een spel), `blue` of `red`.
    De rode balk is voor een link die iets weghaalt.
    In donker volgen de tinten de donkere tokens van elk spel: vulling tint 800, lijn tint 700, tekst tint 200.
    De tokens heten `--hf-colour-strip-background-*`, `--hf-colour-strip-line-*` en `--hf-colour-strip-text-*`, met licht en donker naast elkaar, voor de vijf spellen, `blue` en `red`.
  - **Contrast:** de tekst haalt 4,5:1 op de vulling en de focusring 3:1, voor elke balk, in licht en in donker (`card-strip-css.test.ts`).
  - **Geforceerde kleuren en papier:** de onderstreping en de pijl blijven, de lijn boven de balk blijft een zichtbare lijn en de links hebben de kleur van links van het systeem; op papier heeft de balk geen vulling maar wel zijn lijn.
  - **`CardLink`** kiest zijn pictogram zelf en krijgt `icon="arrow-left"` voor een link terug, die zoals bij `Link` voor de tekst staat.
  - **`GameStatusCard`:** `action` heeft alleen `href` en `label`; het type `button`, het formulier met de GET-knop en `appearance` zijn weg.
    `more` is de tweede link in dezelfde balk.
    Elke kaart van een spel op Fans heeft de balk, welke tag hij ook heeft en ook voor een bezoeker zonder login.
  - **Het watermerk** staat rechtsboven, want de balk zou het dekken, en alleen een witte kaart heeft het nog.
- **Waarom:** een link en een knop zeggen iets anders, voor een schermlezer en voor het toetsenbord, en #1992 houdt ze uit elkaar.
  Een balk onderaan de kaart geeft de link toch een vaste plek en een duidelijke omgeving, en de onderstreping en de pijl maken hem herkenbaar.
  De link is 24 pixels hoog, het minimum van WCAG 2.5.8; een hogere link is de eerste verbetering als een tik naast de tekst mist.
- **Alternatieven:** een `ButtonLink` of een `Button` met `href` (een link die eruitziet als een knop); een link over de hele kaart (twee links in één kaart sluiten dat uit); de GET-knop houden.
- **Later:** sinds 28 december 2026 heeft de blauwe balk de vulling van de zachte kaart en geen tint 50 meer (#2801); zie _De blauwe balk onderaan een kaart heeft het blauw van de zachte kaart_.
  De rest blijft gelden.
- **Later:** 2 januari 2027: in Beheer geldt de balk niet, daar is de link een kaartlink (#3083); zie _Beheer heeft geen balk onder aan een kaart, maar kaartlinks_ in `site/`.
