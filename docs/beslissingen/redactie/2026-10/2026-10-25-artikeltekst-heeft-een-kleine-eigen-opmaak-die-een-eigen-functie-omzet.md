# Artikeltekst heeft een kleine eigen opmaak, die een eigen functie omzet

- **Datum:** 25 oktober 2026
- **Besluit:** de tekst van een artikel heeft een kleine eigen opmaak (alinea's, een kop, een lijst, vet, cursief en een link) en wordt met een eigen functie omgezet, zonder HTML en zonder dependency.
- **Waarom:** een artikel is tekst met een paar kopjes en links.
  Wie het schrijft, hoeft geen HTML te kennen, en wie het account van een schrijver overneemt, kan er geen scripts mee inspuiten.
- **Alternatieven:** Markdown met een bibliotheek (volledig, maar een dependency en veel meer dan we nodig hebben); HTML (gevaarlijk); platte tekst zonder opmaak (te weinig voor een artikel met koppen en links).
- **Hoe:** `parseArticleText` in `apps/site/src/article-text.ts` leest de tekst tot gewone gegevens, en `ArticleText` maakt er elementen van die React escapet.
  Er is geen `dangerouslySetInnerHTML` en geen reguliere expressie die over de hele tekst loopt.
  Elke zoektocht naar een sluitteken stopt bij het eerste teken dat een partner uitsluit, dus de tijd groeit met de lengte van de tekst.
  De tests proberen een regel van een miljoen tekens, een miljoen openende tekens zonder partner en tienduizend regels met vijfduizend alinea's erachter.
  - Een alinea is een stuk tussen lege regels; de regels erin lopen in elkaar over.
  - Een kop is een stuk van één regel dat met `## ` begint, en is een kop van niveau 2.
    Een lijst is een stuk waarvan elke regel met `- ` begint.
    Alles anders is een alinea, ook `# Kop`, `### Kop` en `1. punt`.
  - Vet en cursief staan binnen één alinea of lijstpunt.
    Cursief staat in vet (ook aan het einde: `**vet *cursief***`), niet andersom.
    Een teken met een spatie ertegenaan (`2 * 3 * 4`) en een teken zonder partner blijven staan zoals ze zijn.
    Een kop en de tekst van een link bevatten geen opmaak.
  - Een link gaat naar `https://` met een adres zonder spatie, haakjes, backslash, aanhalingsteken of inlog (`https://www.lc.nl@evil.example`), of naar een pagina van ons die met één `/` begint.
    `//evil.example` en `/\evil.example` weigert de functie, want een browser leest ze als een andere site, net als een adres met een tab of nieuwe regel.
    `http:`, `javascript:`, `data:`, `mailto:` en een adres zonder `https://` blijven gewone tekst, met de tekens erbij.
    Een afbeelding (`![](…)`) is geen opmaak: het uitroepteken blijft staan, en de rest wordt een link.
  - Een link naar een andere site krijgt het pictogram voor een externe link en `rel="noopener"`.
    Er komt geen `nofollow` en geen `noreferrer` bij: de tekst schrijven wij, en een bron mag zien dat bezoekers van ons komen.
    De link opent in hetzelfde tabblad, zoals elke link van de site.
- **Later:** zie _De tekst van een artikel wordt bewaard als Tiptap's JSON, met een lijst van wat mag_ (27 oktober 2026): de tekst is geen eigen opmaak meer maar Tiptap's JSON, en `parseArticleText` en `article-text.ts` zijn weg.
  Wat er over blijft van deze beslissing: er is geen HTML en geen `dangerouslySetInnerHTML`, `ArticleText` maakt elementen die React escapet, en een link gaat alleen naar `https://` of naar een pagina van ons.
  `safeAddress` staat nu in `packages/shared/src/article-document.ts`, en de oude parser leeft voort als bron van de migratie in `packages/db/src/legacy-article-text.ts`.
