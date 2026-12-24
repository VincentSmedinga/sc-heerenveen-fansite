# Inloggen voor het beheer is eigen code, geen Better Auth

- **Datum:** 25 oktober 2026
- **Besluit:** het inloggen (`apps/site/src/beheer`) is eigen code op `node:crypto` en Drizzle, zonder bibliotheek.
  Het issue stelde Better Auth voor met de Drizzle-adapter, de plug-in voor inloglinks en zijn rate limiting.
  Dat hebben we eerst op MariaDB 10.11 geprobeerd (versie 1.7.12, MIT).
- **Wat werkte:** de Drizzle-adapter schrijft naar MariaDB, de plug-in maakt een link die één keer werkt (een tweede keer geeft `INVALID_TOKEN`), en het cookie is `HttpOnly`, `Secure` en `SameSite=Lax`.
  Het pakket heeft geen installatiescript, dus `allowBuilds` bleef gelijk.
- **Waarom toch niet:** vier eisen van het issue moesten we er alsnog omheen bouwen, en de rest is weinig code.
  - De rate limiting telt per IP-adres en route, en bewaart dat adres in de database.
    Het issue wil een telling per e-mailadres en voor de hele site, zonder IP-adressen.
  - De plug-in maakt een token, schrijft het in de database en roept `sendMagicLink` ook aan voor een adres zonder account.
    Dat een adres geen account heeft, blijkt pas bij het gebruik van de link.
    De controle op het account, het gelijk houden van de mail en de tijd van het antwoord zijn dan ons werk.
  - Een sessie loopt bij Better Auth op bij gebruik, met één `expiresIn`.
    "12 uur zonder activiteit én 7 dagen hoe dan ook" kent hij niet; we hadden een eigen controle bij elke aanroep nodig.
  - Standaard schrijft hij het IP-adres en de user agent van het verzoek in elke sessie; dat kan uit, maar het is een instelling die we moeten kennen en bewaken.
  - Het pakket brengt tientallen pakketten mee, waaronder adapters voor Prisma en MongoDB die we niet gebruiken, en een module die telemetrie kan versturen (uit, tenzij je haar aanzet).
    Wat overblijft is een willekeurige token, een hash ervan in de database, drie tabellen en een cookie: ongeveer 250 regels die we kunnen lezen en testen.
    Het project houdt het licht, en voegt geen dependency toe als een paar regels genoeg zijn (zie `CONTRIBUTING.md`).
- **Gevolg:** een nieuwe dependency is er niet: alleen `drizzle-orm` (dezelfde versie als het andere pakket) staat nu ook in `apps/site`.
  Een geheim voor het inloggen is er ook niet: een link en een sessie zijn 256 willekeurige bits, die we als SHA-256 bewaren, en niets wordt ondertekend.
  Er is dus geen nieuwe omgevingsvariabele.
- **Alternatieven:** Better Auth met veel eigen code eromheen, die de plug-in vooral overschrijft.
  Auth.js of Lucia: ook een bibliotheek voor een handvol accounts, en een rate limiting per e-mailadres is daar ook eigen werk.
- **Later:** zie _De code van het inloggen is gedeeld, met een instelling per soort account_ (20 november 2026): de bouwstenen staan niet meer in `apps/site/src/beheer` maar in `apps/site/src/login`.
