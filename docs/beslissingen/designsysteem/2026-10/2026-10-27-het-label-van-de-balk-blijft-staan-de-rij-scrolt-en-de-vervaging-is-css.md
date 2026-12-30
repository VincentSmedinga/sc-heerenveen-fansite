# Het label van de balk blijft staan, de rij scrolt, en de vervaging is CSS

- **Datum:** 27 oktober 2026
- **Besluit:** het label "Op deze pagina:" van `Page.Shortcuts` scrolt niet mee.
  De rij scrolt zijwaarts zonder schuifbalk, met een half afgesneden laatste link en een vervaging aan de rand die er alleen is als er iets te scrollen valt.
  Bij 20em of minder loopt de rij om.
- **Waarom:** wie halverwege de rij is, ziet nog steeds wat de rij is.
  Een afgesneden link en een vervaging zeggen dat er meer is, zonder schuifbalk.
  Bij 400% zoom mag de pagina niet zijwaarts scrollen (WCAG 1.4.10), dus daar loopt de rij om.
  20em volgt de lettergrootte van de bezoeker, dus wie grotere tekst heeft, krijgt de omlopende balk eerder dan bij 320 pixels.
- **Hoe:** de vervaging is een `mask-image` met twee lengtes (`--hf-shortcuts-fade-start` en `--hf-shortcuts-fade-end`, geregistreerd met `@property`).
  Een animatie met `animation-timeline: scroll(x self)` verandert ze met de afstand die de rij is gescrold: links komt de vervaging na 4% van de scrollafstand, rechts is ze weg bij 96%.
  Zonder iets om te scrollen is de tijdlijn niet actief, dus er is geen vervaging.
  Een browser zonder `animation-timeline` krijgt een vaste vervaging rechts en ruimte achter de laatste link.
  De animatie volgt het scrollen en heeft geen tijd van zichzelf, dus ze hoort niet bij de tokens van Beweging en valt niet onder "minder beweging": er beweegt niets zolang de bezoeker niet scrolt.
  De overgang van kleur en vulling van een link neemt wel de tokens: de korte duur voor de kleur (Aanwijzen) en de snelle voor de vulling bij indrukken (Ingedrukt en geselecteerd).
  De rij heeft aan alle kanten 5 pixels ruimte, zodat het scrollgebied de focusrand niet afsnijdt.
  De rij snapt ook (`scroll-snap-type: x proximity`, met `scroll-snap-align: start` op elk item en `scroll-padding-inline` gelijk aan de breedte van de vervaging plus de ruimte van de lijst, aan beide kanten): het begin van een link komt tot rust op het begin van de rij.
  Het is `proximity` en niet `mandatory`, zodat de rij alleen snapt als ze bij een link stopt, en een langzame beweging of het toetsenbord niet wordt tegengehouden.
  Een omlopende rij scrolt niet en snapt dus niet.
  Een browser scrolt een link met de focus alleen in beeld als hij bijna onzichtbaar is: een link die half in beeld staat of onder de vervaging, blijft staan, met een focusrand die is afgesneden of vervaagd.
  Daarom heeft de rij een klein onderdeel met JavaScript (`ShortcutsRow`, een `onFocus`): staat de link met de focus niet vrij van de vervaging, dan scrolt de rij hem naar het begin van de rij, achter de vervaging.
  Dat is ook waar de rij snapt, dus het snappen scrolt hem niet terug.
  Het doet dat alleen voor het toetsenbord (`:focus-visible`): bij een druk met een vinger of de muis zou de rij de link onder de vinger weg scrollen, en dan gaat de klik verloren.
  De links zelf werken zonder JavaScript; zonder blijft alleen dit scrollen met het toetsenbord weg.
  De balk blijft aan de bovenkant van het venster plakken als de pagina scrolt (`position: sticky`, onder de bovenrand van een telefoon met een inham), zodat de links bij de hand zijn langs de hele pagina.
  Een omlopende balk plakt niet, want hij is te hoog (bij 320 pixels bijna 200 pixels) en zou een groot deel van een klein venster innemen.
  De pagina houdt bij een link naar een kop ruimte voor de balk (`scroll-padding-block-start`, de hoogte in `--hf-shortcuts-height`), zodat de kop eronder staat en niet erachter.
- **Alternatieven:** het label scrolt mee (de woorden verliezen hun uitleg); een balk die niet blijft plakken (na een stuk scrollen moet je terug naar boven voor de links); een schuifbalk (lelijk, en op een telefoon niet te zien); altijd omlopen op een smal scherm (de balk wordt twee of drie regels hoog); de vervaging met JavaScript (meer code, en het schuift pas na het laden op zijn plek).
- **Later:** de balk plakt onder de bovenste rij van de header waar die blijft staan; zie _De bovenste rij van de header blijft staan_ (29 december 2026).
- **Later:** de 5 pixels ruimte zijn niet meer nodig om de focusrand heel te houden; zie _De focusrand in een menubalk staat binnen de link_ (30 december 2026).
  De ruimte zelf blijft.
- **Later:** boven en onder de links is de ruimte nu 6 pixels, in deze balk onder 5 met de lijn erbij, en aan de zijkanten 5; zie _De balken boven aan een pagina zijn in stappen van 4 pixels hoog_ (30 december 2026).
