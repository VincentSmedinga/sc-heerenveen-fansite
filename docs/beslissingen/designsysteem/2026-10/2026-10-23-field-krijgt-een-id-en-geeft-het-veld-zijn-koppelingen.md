# Field krijgt een `id` en geeft het veld zijn koppelingen

- **Datum:** 23 oktober 2026
- **Besluit:** je geeft `Field` de `id` van het veld, en het zet op zijn kind (een `Input`, `Textarea` of `Select`) de `id`, `aria-describedby`, `aria-invalid` en `required`.
  De hulptekst krijgt de id `<id>-hint` en de foutmelding `<id>-error`.
  De hulptekst is een `string`: gewone tekst, zonder links of lijsten, net als de foutmelding.
  Een veld is verplicht tenzij `required={false}`, en alleen een veld dat niet verplicht is, zegt dat in het label: "(niet verplicht)".
- **Waarom:** de `id` hoort bij het veld en is ook het doel van een link in de `ErrorSummary`, dus hij moet voorspelbaar zijn en niet gegenereerd.
  Een kind dat `Field` aanpast met `cloneElement` houdt het sjabloon kort: `<Field …><Input name="naam" /></Field>`.
  We vragen alleen wat we echt nodig hebben, dus verplicht is de gewone staat en hoeft geen label.
  Een woord als "niet verplicht" kan iedereen lezen, en een sterretje hoeft niemand te raden (3.3.2).
  Een schermlezer zegt dat een veld verplicht is, want het veld heeft het attribuut `required`.
- **Later:** zie _Een veld kan "niet verplicht" weglaten, en de wedstrijdschermen doen dat_.
  Wat hier staat blijft de gewone staat; `hideOptional` laat het woord weg.
- **Alternatieven:** een render-prop (`{(veld) => <Input {...veld} />}`), die explicieter is maar elk veld langer maakt; of een context, die in een servercomponent niet werkt zonder dat `Field` een clientcomponent wordt.
  Of een `id` die `useId` maakt: de `ErrorSummary` kent die niet, tenzij de pagina hem doorgeeft.
  Of een hulptekst van het type `ReactNode`, zodat er een link in kan; dat raden we af, want sommige schermlezers, zoals VoiceOver, slaan opgemaakte tekst in een beschrijving over.
