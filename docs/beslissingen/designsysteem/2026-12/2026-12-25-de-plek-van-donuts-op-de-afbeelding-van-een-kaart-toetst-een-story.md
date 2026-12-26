# De plek van donuts op de afbeelding van een kaart toetst een story

- **Datum:** 25 december 2026
- **Besluit:** een story in het project `stories` van Vitest drukt op de knop van de kaart, tekent de afbeelding in een leeg frame zonder de stijlen van de pagina en vergelijkt daar de plaats en de maat van elke donut, ring en totaal (#2603).
  De story heeft de tags `!dev` en `!autodocs`: hij is een test, geen voorbeeld.
- **Waarom:** jsdom rekent geen opmaak uit, en de fout zat alleen in de afbeelding.
  Dit is een uitzondering op "maten, breedtes en uitlijning krijgen geen e2e-test": de afbeelding ziet niemand in Storybook of in de review, tenzij die op de knop drukt.
  Deze fout bleef zo ruim twee weken onopgemerkt.
- **Alternatieven:** een e2e-test van de site (zwaarder, en heeft de database nodig); een test die alleen controleert of `justify-self` in de CSS staat (bewijst niets over de afbeelding); geen test.
- **Later:** zie _De donutgrafiek verdwijnt uit het designsysteem_ (26 december 2026, #2617): `DonutChart` bestaat niet meer.
