# Op `/podcasts` kies je podcasts met selectievakjes in een fieldset

- **Datum:** 31 oktober 2026
- **Besluit:** het filter per podcast op `/podcasts` is een formulier met `method="get"` naar `/podcasts`, met een `fieldset` en een `legend` "Podcasts", een selectievakje per podcast (`name="podcast"`, de `slug` als waarde) en een knop "Toon".
  Het is dezelfde aanpak als bij de bronnen op `/nieuws` (_Op `/nieuws` kies je bronnen met selectievakjes in een fieldset_), met hetzelfde onderdeel, `CheckboxGroup`.
  - **Geen vinkje betekent alle podcasts**, en alle vinkjes ook.
    Vanaf het eerste vinkje toont de pagina alleen de aangevinkte podcasts.
    "Alle podcasts" als link vervalt.
  - **Het adres** is `?podcast=a&podcast=b`, in de volgorde van de lijst, en `?pagina=N` blijft.
    Een adres met alle podcasts is dezelfde pagina als het adres zonder `podcast`: het canonieke adres en de adressen van de paginering hebben geen `podcast`.
    Een onbekende slug, een slug die twee keer voorkomt en een verkeerde `pagina` geven "niet gevonden".
    Een nieuwe keuze begint op pagina 1, omdat het formulier geen `pagina` verstuurt.
  - **De kaart staat bovenaan de zijbalk**, lichtblauw, en de pagina heeft dus altijd een zijbalk zolang er podcasts zijn.
    De maten van `/nieuws` (46 rem, 2 rem en 16 rem) gelden hier niet; de zijbalk heeft de gewone breedte.
  - **Eén podcast aangevinkt:** de naam van de podcast staat niet bij elke aflevering, want hij staat in de kop ("Podcasts van A") en in het vakje, en de naam blijft in elke regel voor een schermlezer (`showSource` van `NewsItem`).
    De kaart "Over A" met de beschrijving en de links naar Apple Podcasts en Spotify staat dan onder de kaart met de vakjes, op een warm vlak, zodat de twee kaarten niet allebei lichtblauw zijn.
    Bij geen vinkje, bij alle vinkjes en bij meer dan één vinkje is er geen kaart "Over".
  - **De titel en de kop** noemen de gekozen podcasts: "Podcasts van A en B", bij meer podcasts "A, B en C", en "Podcasts" voor alle podcasts.
- **Waarom:** met links kun je één podcast kiezen en met vakjes meer, en een formulier met een GET geeft een adres dat je kunt delen en werkt zonder JavaScript.
  Dezelfde regels als op `/nieuws` houden de twee pagina's gelijk voor wie ze gebruikt, en voor wie ze onderhoudt: de functies die het adres lezen en maken staan voor beide in `src/filter-query.ts`.
- **Gevolg:** de queries `listPodcastEpisodes` en `countPodcastEpisodes` nemen `podcasts`, een lijst slugs, in plaats van `podcast`.
  De server bewaart de pagina's per keuze, met de podcasts in de volgorde van de lijst.
  `Filter` heeft geen pagina meer die hem gebruikt.
  We laten hem staan; of hij weg moet, beslist de projecteigenaar.
- **Alternatieven:** de kaart "Over" ook tonen bij meer podcasts (dan zijn het er meer dan de zijbalk aankan, en de teksten zijn per podcast).
  De maten van `/nieuws` ook hier gebruiken (dat vraagt de projecteigenaar apart).
  Alle vakjes aangevinkt als een eigen adres laten bestaan (twee adressen voor dezelfde pagina).
- **Later:** zie _De vier vlakken van een kaart hebben een betekenis, en elke kaart volgt de eerste regel die past_ (1 november 2026): de kaart "Over A" blijft warm, maar niet meer om de twee kaarten uit elkaar te houden: een beschrijving van de maker met links om te luisteren is een uitnodiging.
- **Later:** op papier is de kaart met de vakjes er niet, en de kaart "Over" wel (14 december 2026, #2111).
  De kop van de pagina noemt de gekozen podcasts; zie _Op papier staan geen knoppen of menu's, en wat je koos, staat er als tekst_ in `designsysteem/`.
- **Later:** zie _Een vinkje bij de bronnen of podcasts past het filter meteen toe_ (24 december 2026, #2546): met JavaScript is er geen knop "Toon" meer.
- **Later:** zie _De kaart over een podcast is zacht_ in `site/` (25 december 2026, #2597): de kaart "Over …" is nu zacht, en de kaart met de vakjes warm.
