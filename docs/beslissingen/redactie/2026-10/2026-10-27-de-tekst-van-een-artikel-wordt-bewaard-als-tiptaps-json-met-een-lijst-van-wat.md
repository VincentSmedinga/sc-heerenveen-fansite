# De tekst van een artikel wordt bewaard als Tiptap's JSON, met een lijst van wat mag

- **Datum:** 27 oktober 2026
- **Besluit:** de tekst van een artikel wordt bewaard als Tiptap's JSON, gecontroleerd tegen een lijst met toegestane onderdelen, en door een eigen functie omgezet naar componenten.
  Er komt geen HTML in de database en niet in de sjablonen.
- **Waarom:** de editor werkt in JSON, dus er is geen vertaalslag die kan misgaan, en er is ruimte voor foto's en tabellen later.
  De lijst met toegestane onderdelen houdt de veiligheid van de oude opmaak.
- **Alternatieven:** de oude opmaak houden en Tiptap erin en eruit omzetten (geen migratie, maar een vertaling die een artikel kan veranderen en twee formaten om te onderhouden); HTML bewaren (vraagt een schoonmaker en `dangerouslySetInnerHTML`, en keert _Sjablonen bevatten geen HTML_ om).
- **Hoe (4 november 2026):**
  - `readArticleDocument` in `packages/shared/src/article-document.ts` controleert de JSON bij elke opslag, en bouwt het document opnieuw op uit wat op de lijst staat.
    De lijst: alinea, kop van niveau 2, lijst met bolletjes (elk punt één alinea), en de tekens vet, cursief en link.
    Een ander onderdeel, een ander teken, een kenmerk dat niet op de lijst staat, een tweede lijst in een lijst en een link naar iets anders dan `https://` of `/` weigert de functie.
    Omdat de vorm vastligt, wordt een document nooit dieper dan een punt in een lijst, en een diepe nesting wordt bij het eerste onderdeel geweigerd.
  - Wat de functie teruggeeft is de tekst om te bewaren, met de sleutels in de volgorde van Tiptap, zodat dezelfde tekst altijd dezelfde string is en opslaan zonder wijziging geen nieuwe versie maakt.
    Een besturingsteken wordt een spatie, en een stukje tekst zonder tekens valt weg.
  - De grens van 20.000 tekens telt de zichtbare tekst (`textLength`).
    De JSON zelf mag hoogstens 1.000.000 tekens zijn (`articleJsonMaxLength`): een tekst van 20.000 tekens met overal een teken van opmaak is zo'n 420.000 tekens JSON, dus dat past ruim.
  - Een weigering komt terug bij het veld `tekst`, in woorden die zeggen wat te doen, met de ingevulde tekst terug in het formulier.
    Alleen iets anders dan de editor kan een onderdeel of een JSON sturen die niet klopt, dus die fouten zeggen niet meer dan wat er mis is.
  - `ArticleText` leest de JSON met dezelfde functie en toont niets bij een tekst die niet klopt, zoals een tekst die met SQL in de database kwam.
    Onderdelen die hetzelfde teken delen gaan in één element, zoals de editor ze schrijft: `<strong>a <em>b</em> c</strong>` en niet drie `strong`.
  - Het adres van een link is strenger dan dat van de editor (`safeAddress`): ook een adres met een inlog, een backslash of een aanhalingsteken wordt geweigerd, zoals de oude functie al deed.
- **Migratie:** `migrateArticleBodies` in `packages/db/src/article-body-migration.ts` zet de tekst van elk artikel en elke versie van de oude opmaak om in JSON, met `legacy-article-text.ts`, een kopie van de oude `parseArticleText`, als bron.
  Ze draait na de migraties van het schema, bij het starten van de site en bij `pnpm db:migrate`, en is te herhalen: een tekst die JSON van een document is, in welke vorm ook (ingesprongen, of met de sleutels in een andere volgorde), wordt in de vorm van de site gezet als de site hem accepteert, en blijft anders zoals hij is, dus hij wordt nooit een alinea met ruwe JSON.
  Alle rijen veranderen in één transactie en alleen als de rij nog de tekst heeft die gelezen is, dus een run die stopt laat niets half achter, en een opslag tussendoor wordt niet overschreven.
  Alleen `body` verandert: `updated_at`, de versies en de logregels blijven.
  Een test zet een artikel met elk onderdeel om en vergelijkt de pagina die een bezoeker ziet met wat de oude functie ervan maakte.
  `legacy-article-text.ts` kan weg zodra acceptatie en de echte site de migratie hebben gedraaid.
- **Nadeel:** een artikel dat met SQL in de database komt, moet nu JSON zijn (zie `docs/artikelen.md`).
  Van de oude opmaak kunnen versies van vóór de migratie niet meer terug naar die opmaak: de JSON is de enige vorm.
