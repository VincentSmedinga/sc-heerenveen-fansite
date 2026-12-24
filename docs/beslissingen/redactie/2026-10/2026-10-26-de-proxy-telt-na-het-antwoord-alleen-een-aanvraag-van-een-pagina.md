# De proxy telt, na het antwoord, alleen een aanvraag van een pagina

- **Datum:** 26 oktober 2026
- **Besluit:** het tellen draait in de proxy (`apps/site/src/proxy.ts`, het `proxy.ts` van Next.js 16, dat op Node.js draait), die al voor elk verzoek draait.
  De proxy geeft het tellen aan `event.waitUntil` en wacht er niet op, dus de pagina wacht niet op de database.
  Een fout bij het tellen komt in het logboek, hoogstens één keer per minuut, en de pagina merkt niets.
  Wacht de database niet (te langzaam of weg), dan laat het tellen na 5 seconden los, en neemt het hoogstens 20 tellingen tegelijk aan; de rest valt weg.
- **Wat telt:** een GET met `Accept: text/html` voor een pad uit `pages.ts`, `/contact/verstuurd` of `/redactie/<slug>` van een artikel dat de database kent.
  De zoekvraag telt niet mee: `/?nieuws=15` en `/podcasts?podcast=…` tellen voor `/` en `/podcasts`.
  Bestanden, `/_next`, `/beheer`, `robots.txt`, `sitemap.xml`, de feed en het manifest staan op geen lijst en tellen dus niet.
  Een pad dat niet bestaat telt ook niet, en ook geen verzoek met een prefetch-header (`Sec-Purpose`, `Purpose` of `X-Moz`).
  Een test loopt de `page.tsx`-bestanden na en laat falen als er een pagina bijkomt die op geen lijst staat.
- **Waarom:** de proxy ziet elk verzoek voordat de cache en de pagina erbij komen, dus een pagina uit een cache telt ook.
  Een teller in de pagina zelf telt niet als de pagina uit een cache komt, en vraagt dat elke pagina eraan denkt.
  Een eigen route die de browser aanroept, zou een script vragen; we willen geen script.
  Het kost per bezoek twee tot drie korte opdrachten voor de database, na het antwoord, en misschien een eigen verbinding naast die van de pagina's: de proxy is een eigen bundel van Next.js.
- **Let op:**
  - De proxy ziet de status van het antwoord niet.
    Een pad dat bestaat telt dus ook als de pagina een 404 geeft (`/podcasts?pagina=99`) of de foutpagina toont (de database is weg).
    Een artikel controleren we wel, met één opzoeking.
  - Next.js haalt zijn eigen headers (`RSC`, `Next-Router-Prefetch`) weg voordat de proxy het verzoek ziet, en zo'n verzoek vraagt geen HTML.
    Alleen een aanvraag van een hele pagina telt, en dat is elke klik, want de site heeft geen `next/link`.
    Een test controleert dat er geen `next/link` in de code staat; komt hij er toch, dan telt een klik niet meer en moet dit besluit opnieuw.
  - Een bezoeker die de pagina uit de cache van zijn browser haalt (terug in de geschiedenis), doet geen verzoek en telt niet.
- **Alternatieven:** tellen in `layout.tsx` (telt niet bij een pagina uit een cache; de pagina's zijn nu `force-dynamic`, maar dat verandert misschien); een eigen route met een afbeelding of script (vraagt een script of een extra verzoek); de logbestanden van de hosting lezen (zie hierboven).
- **Later:** zie _Een klik op een schakelaar telt niet als paginaweergave_ (4 november 2026): de site heeft nog steeds geen `next/link`, maar de drie schakelaars wisselen met JavaScript in de pagina met `useRouter`, en die klik telt niet.
  "Elke klik is een hele pagina" geldt dus voor een link, en niet voor een schakelaar.
- **Later:** zie _De teller van bezoeken geeft voorrang aan pagina's_ (22 december 2026) in `hosting-en-data/`: de teller neemt hoogstens één telling tegelijk aan, niet 20, en slaat een bezoek over zonder vrije verbinding.
- **Later:** sinds 22 december 2026 telt de site niet meer zelf (zie _De site telt zelf geen bezoeken meer_ in `redactie/`): de proxy telt niets meer en zet alleen headers.
