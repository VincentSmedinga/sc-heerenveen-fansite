# De tabel `articles`: een mediumtext, een sleutel naar het account en een controle op het adres

- **Datum:** 25 oktober 2026
- **Besluit:**
  - `body` is een `mediumtext` (16 MB): een artikel past ruim in een `text` (64 kB), maar de grens van het beheer staat dan niet in het schema, en een `mediumtext` heeft geen nadeel.
    `title`, `slug`, `intro` en `author` zijn `varchar` van 120, 80, 300 en 100 tekens, en een tekst die te lang is, laat de opdracht falen in plaats van hem af te kappen, zolang MariaDB op zijn standaardinstelling staat (strikt).
  - `slug` is uniek en heeft een CHECK-regel die alleen kleine letters, cijfers en enkele streepjes toestaat.
    De regel begint met `(?-i)`, want de collatie `utf8mb4_unicode_ci` negeert hoofdletters en `[a-z]` zou ze anders doorlaten.
  - `created_by` heeft een foreign key naar `admin_users`, zonder cascade.
    Een account wordt uitgezet (`admin:revoke`) en nooit verwijderd, dus de schrijver van elk artikel blijft bekend, en het verwijderen van een account met artikelen faalt, net als bij het logboek.
  - `published_at` heeft een index voor de vraag naar het nieuwste artikel.
  - `updated_at` krijgt bij een wijziging geen waarde van de database: wie een artikel verandert, zet het zelf, zoals de SQL-opdrachten in `docs/artikelen.md` doen.
    De sitemap gebruikt hem niet.
- **Waarom:** het schema dwingt af wat een pagina nodig heeft, ook als iemand rechtstreeks met SQL werkt, zoals de eigenaar tot #264 klaar is.
- **Alternatieven:** een `text` voor `body` (kleiner, maar het scheelt niets en 64 kB is vlug bereikt); de opmaak van het adres alleen in de code controleren (de SQL-opdrachten van de eigenaar komen er dan omheen); `ON DELETE CASCADE` of `SET NULL` voor `created_by` (een artikel mag niet stil verdwijnen of zijn schrijver kwijtraken).
- **Later:** de tabel heeft ook `updated_by`, verplicht en met dezelfde foreign key, en wie een artikel verandert zet hem samen met `updated_at`; zie _Een artikel bewaart wie het veranderde en elke versie van de tekst_.
- **Gecontroleerd:** `articles.test.ts` en `articles-migration.test.ts` van `@fansite/db`, op een echte MariaDB: het adres, de lengtes, de unieke sleutel (ook met een spatie erachter), de foreign key, accenten en een emoji in de tekst, een tekst van een miljoen tekens, en dat de migratie de rijen van andere tabellen met rust laat.
