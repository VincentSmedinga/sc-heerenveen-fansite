# De balk van "Op land" toont landcodes van twee letters

- **Datum:** 27 december 2026
- **Besluit:** elke link in de balk van "Op land" is de landcode, zoals NL, DK en SE (#2745).
  Engeland, Schotland, Noord-Ierland en Wales heten ENG, SCT, NIR en WLS, en de spelers zonder land staan onder "Onbekend".
  Een schermlezer hoort na de code de volle naam, zoals "NL Nederland".
  Daarvoor kan een link van `Page.Shortcuts` een `name` krijgen, die niet te zien is.
  De koppen van de kaarten en de rest van de pagina houden de volle namen.
- **Waarom:** met volle namen passen er op een desktop ongeveer 11 van de 57 landen in beeld, met twee letters ongeveer 23.
  De site gebruikt deze codes al.
  De naam van de link begint met de letters die je ziet, zodat spraakbediening werkt (WCAG 2.5.3).
- **Alternatieven:** de volle namen; codes van drie letters zoals bij toernooien (bekender, maar langer en een nieuwe lijst).
