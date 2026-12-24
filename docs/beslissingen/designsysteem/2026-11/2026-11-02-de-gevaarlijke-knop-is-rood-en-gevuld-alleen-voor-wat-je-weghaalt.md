# De gevaarlijke knop is rood en gevuld, alleen voor wat je weghaalt

- **Datum:** 2 november 2026
- **Besluit:** `Button` krijgt een derde uitvoering, `appearance="danger"`, met de klasse `hf-button-danger`.
  De knop is rood en gevuld en is alleen voor een actie die iets weghaalt, zoals "Invoer weghalen".
  Hij heeft verder geen ander gedrag dan de andere knoppen.
  - **Twee nieuwe tokens:** `--hf-colour-background-button-danger` en `--hf-colour-background-button-danger-hover`.
    Het vlak is rood-700 in licht en rood-300 in donker, en onder de muis rood-800 in licht en rood-200 in donker.
  - **Dezelfde tekst:** de tekst is die van de gevulde knop, `--hf-colour-text-on-button`, dus er komt geen token voor de tekst bij.
  - **De rand:** de rand heeft de kleur van het vlak, zoals bij de gevulde knop.
- **Waarom:** de beheerschermen voor een wedstrijd (#592) hebben een actie die een invoer terugzet.
  Dat moet er anders uitzien dan "Opslaan" en een eigen stap kosten, dus rood en gevuld.
  Gemeten haalt de tekst 7,48:1 op het vlak in licht en 9,97:1 onder de muis, in donker 9,06:1 en 12,19:1 (eis 4,5:1).
  Het vlak zelf haalt 3:1 en meer tegen de pagina en de vier vlakken van een kaart: in licht 6,16:1 tot 7,48:1, in donker 6,18:1 tot 9,06:1.
  Onder de muis gaat het vlak een stap verder in dezelfde richting als bij de gevulde knop: donkerder in licht, lichter in donker.
  Een test (`button-danger-css.test.ts`) houdt deze getallen vast.
- **Alternatieven:** de gevulde knop met rode tekst eromheen (de kleur draagt dan alles en de knop lijkt op een gewone actie); een rode zachte knop (even rustig als "Annuleren", dus geen stap die je opvalt); een eigen onderdeel zoals `DangerButton` (dubbel werk bij elke wijziging aan knoppen, zie _Button heeft een zachte uitvoering, met een rand die het contrast draagt_); `red-600` als vlak (haalt met witte tekst ook 5,79:1, maar rood-700 is het rood van het accent en van een verloren wedstrijd, zodat het rood één familie blijft).
