# Een zoekpagina krijgt een filterkaart, een chip en een regel met de uitslagen

- **Datum:** 12 november 2026
- **Besluit:** het designsysteem krijgt drie componenten voor een pagina die zoekt (#1150): `FilterCard`, `Chip` met `ChipList`, en `OutcomeLine`.
  `Page.Sidebar` krijgt de optie `start` en `CheckboxGroup` een aantal achter elk vakje (`count`).
  - **FilterCard:** een `Disclosure` met de filters.
    Op een telefoon is het een uitklapper boven de resultaten, dicht als er al gekozen is.
    Vanaf 52rem staan de filters altijd in beeld en is de samenvatting weg.
    Dat laatste doet `::details-content`, dat nog niet overal werkt: zonder blijft het een uitklapper, die werkt ook.
  - **Chip:** een keuze die geldt, als link die de keuze weghaalt, met een kruis dat versiering is en de tekst "weghalen" voor een schermlezer.
  - **OutcomeLine:** de `OutcomeBar` smal naast een tekst met de aantallen; de tekst draagt de betekenis.
    Later: die balk is nu een `SplitBar` zonder getallen (_`OutcomeBar` wordt `SplitBar`, een balk in delen die zijn getallen kan tonen_, 4 december 2026).
  - **Page.Sidebar `start`:** de zijbalk staat vóór de hoofdkolom in de bron, op een breed scherm als kolom links van 17,5rem, en op een telefoon boven de hoofdkolom.
- **Waarom:** de filters horen bij een telefoon boven de resultaten en bij een breed scherm ernaast, en alleen zo blijft de volgorde in de bron gelijk aan die op het scherm.
  De aantallen achter de vakjes en de chips hebben anders geen eigen plek.
- **Alternatieven:** de filters in de zijbalk rechts, onder de resultaten op een telefoon; twee keer dezelfde filters (een uitklapper en een kaart) met CSS verborgen; een component in `apps/site`.
