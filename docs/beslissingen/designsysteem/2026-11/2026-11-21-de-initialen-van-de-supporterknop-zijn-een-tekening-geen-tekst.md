# De initialen van de supporterknop zijn een tekening, geen tekst

- **Datum:** 21 november 2026
- **Besluit:** de initialen op de borst van de supporterknop zijn lijnen in de tekening, geen tekst (#1490).
  - Elke hoofdletter van A tot Z is een lijn met ronde uiteinden, in een vak van 4 bij 5, zoals de rest van de supporter (`glyphs.ts`).
    Een letter met een accent krijgt de letter zonder accent: É wordt E.
    Voor een letter uit een ander schrift is er geen tekening, en dan staat er niets op de borst.
  - De naam van de knop blijft "Mijn account", zoals het issue zegt.
    De tekening, met de initialen, is verborgen voor hulptechnologie.
  - De regel voor de initialen is `screenNameInitials` in het designsysteem, met tests: de eerste letter van het eerste en van het laatste deel van de naam, gesplitst op spatie, koppelteken en laag streepje, zonder cijfers.
- **Waarom:** als tekst zijn twee initialen zichtbare tekst in de link, en dan eist axe dat ze in de naam staan (`label-content-name-mismatch`, WCAG 2.5.3).
  De projecteigenaar wil de naam "Mijn account" houden.
  Als lijnen horen de initialen bij het plaatje, zoals de sjaal, en zijn ze geen label.
  Lijnen tekenen ook overal hetzelfde, zonder lettertype in een masker.
  De site heeft de regel alleen via de knop nodig, dus `@fansite/shared` hoeft hem niet te hebben.
- **Alternatieven:** de initialen als tekst en de naam "Mijn account, BS" (de eigenaar wil de naam van het issue); de regel van axe uitzetten (dat verzwakt een test); de regel in `@fansite/shared` (niemand anders gebruikt hem).
- **Later:** (27 november 2026, #1710) de initialen zijn nu uit de schijf in de ring gesneden, niet meer uit de borst.
  Ze blijven een tekening, met dezelfde letters en dezelfde regel.
