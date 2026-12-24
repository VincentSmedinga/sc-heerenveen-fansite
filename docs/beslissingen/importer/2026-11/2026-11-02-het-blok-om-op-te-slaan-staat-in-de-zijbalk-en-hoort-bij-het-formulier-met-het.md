# Het blok om op te slaan staat in de zijbalk en hoort bij het formulier met het attribuut `form`

- **Datum:** 2 november 2026
- **Besluit:** het veld "Reden" en de knop "Opslaan" staan in de zijbalk, buiten het `form`-element van de kaarten, en horen er met het attribuut `form="wedstrijd"` bij.
  - `MatchFormProvider` houdt de toestand van het formulier (`useActionState`) en deelt hem met drie delen: de foutenlijst, de kaarten en het blok om op te slaan.
    De pagina zelf blijft een servercomponent en zet `Page.Main` en `Page.Sidebar` om de delen heen.
  - `Page.Sidebar` heeft een nieuwe eigenschap `sticky`: vanaf 52 rem blijft de zijbalk in beeld terwijl de hoofdkolom scrolt.
    Een gridelement blijft binnen zijn gridgebied, en dat is zo hoog als de hoofdkolom.
  - Een `Form` met kaarten erin zet de ruimte van de pagina tussen de kaarten.
  - Een `FieldGroup` met een teken (het streepje in een stand) houdt zijn sporen bij elkaar aan het begin, zodat de twee velden naast elkaar staan.
  - "Invoer weghalen" is een eigen formulier in een `Disclosure`, in de zijbalk.
    Het blok staat open als de reden ontbreekt, ook zonder JavaScript, want dan maakt de server de pagina opnieuw.
  - De knoppen van een doelpunt zijn die van `InputTable`.
    De knop "Doelpunt toevoegen" heeft geen `id`, dus de pagina zoekt hem op zijn waarde om hem de focus te geven.
- **Waarom:** het blok om op te slaan moet naast een lange hoofdkolom in beeld blijven.
  `Page.Main` en `Page.Sidebar` zijn twee kolommen van de `Page.Body` die geen gemeenschappelijk element hebben.
  Het attribuut `form` is HTML en werkt zonder JavaScript.
  De Enter-toets in een veld van de kaarten slaat nog op met de verborgen eerste knop, en de knop in de zijbalk verstuurt hetzelfde formulier.
- **Nadeel:** de pagina is een client-eiland van drie delen die een provider delen.
  Een zijbalk die hoger is dan het venster, scrolt zelf; dat is een tweede scrollgebied naast de pagina.
- **Alternatieven:** het hele formulier om `Page.Body` heen; dat verandert de indeling van de site, die de layout tekent.
  Het blok om op te slaan twee keer maken, een in de hoofdkolom en een in de zijbalk; dan zijn er twee velden "Reden" met dezelfde naam.
  Een vaste balk onderaan met JavaScript; dat werkt niet zonder JavaScript en het ontwerp wil geen vaste balk op een telefoon.
  De seizoenen van de lijst uit de cache van de publieke pagina's halen; een wedstrijd die een minuut geleden is toegevoegd, staat er dan niet, en de redactie moet hem zien.
- **Later:** zie _De pagina's van het beheer gebruiken het raster, met de knoppen om op te slaan in de werkbalk_ (12 november 2026): het blok om op te slaan staat niet meer in een plakkende zijbalk; de knoppen staan in de werkbalk en aan het einde van het formulier, en `Page.Sidebar` met `sticky` is er niet meer.
