# De velden van een artikel worden altijd op de server gecontroleerd en schoongemaakt

- **Datum:** 25 oktober 2026
- **Besluit:** de server controleert alles wat het formulier stuurt (`apps/site/src/beheer/article-form.ts`), ook als de browser het al deed:
  - titel (120), intro (300), auteur (100) en adres (80) zijn één regel: besturingstekens en dubbele spaties worden één spatie;
  - de tekst (20.000 tekens, geteld in tekens zoals de kolom) houdt zijn regels en lege regels, krijgt `\n` als regeleinde en verliest besturingstekens en lege regels aan beide kanten, zodat opslaan en weer openen niets verandert;
  - het adres heeft alleen kleine letters, cijfers en enkele streepjes, is uniek (de unieke sleutel beslist, dus twee gelijktijdige opslagen geven één artikel en één fout) en is niet de eerste naam van een pagina van de site (`reservedSlugs`, met een test die faalt bij een nieuwe pagina);
  - een leeg adres wordt het voorstel uit de titel, en geeft een fout als de titel niets heeft om een adres van te maken.
- **Waarom:** de tabel wijst een te lange tekst af (zie _De tabel `articles`: een mediumtext, een sleutel naar het account en een controle op het adres_), maar de schrijver moet weten welk veld en hoe.
  De tekst is geen HTML en `ArticleText` maakt er elementen van, dus er is niets te escapen bij het opslaan.
  Een artikel staat op `/redactie/<adres>`, dus een adres als `bronnen` botst nu niet; de lijst voorkomt verwarring en houdt de weg open om artikelen later bovenaan de site te zetten.
- **Alternatieven:** de browser laten controleren met `maxLength` (die kapt een geplakte tekst stil af, en de schrijver ziet het niet); geen grens aan de tekst (de kolom houdt 16 MB, maar een tekst van die lengte is niet te lezen en niet te controleren).
- **Later:** zie _De tekst van een artikel wordt bewaard als Tiptap's JSON, met een lijst van wat mag_ (27 oktober 2026): de tekst is niet meer de opmaak met regels en lege regels maar JSON, `cleanBody` is weg, en de grens van 20.000 tekens telt de zichtbare tekst.
  De andere velden blijven zoals ze waren.
