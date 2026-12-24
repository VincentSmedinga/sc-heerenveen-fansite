# Een link en een sessie bewaren we als SHA-256, in de database

- **Datum:** 25 oktober 2026
- **Besluit:** een inloglink en een sessie zijn 32 willekeurige bytes (base64url).
  De tabellen `admin_login_links` en `admin_sessions` bewaren alleen de SHA-256 ervan.
  Een link werkt 15 minuten en één keer: de site verwijdert de rij en gaat alleen door als er precies één rij weg was, dus twee verzoeken tegelijk loggen niet allebei in.
  Een sessie is geldig zolang het minder dan 12 uur geleden is dat hij is gebruikt én minder dan 7 dagen geleden dat hij begon; `findSession` rekent dat bij elk verzoek na met `created_at` en `last_seen_at`, dus de 7 dagen zijn echt absoluut, ook voor een sessie die elk uur wordt gebruikt.
  Een sessie die is afgelopen, wordt weggehaald.
  `admin:revoke` zet het account uit en verwijdert zijn sessies en links; elk volgend verzoek vindt geen sessie meer.
  Uitloggen verwijdert de rij.
- **Waarom:** een kopie van de database logt dan niemand in, en 256 willekeurige bits raad je niet, dus een hash zonder zout is genoeg.
  Op de server bewaren maakt intrekken meteen werkzaam; een token met een einddatum erin (JWT) kan dat niet.
- **Het cookie:** `beheer-sessie`, `HttpOnly`, `Secure`, `SameSite=Lax`, `Path=/beheer`, `Max-Age` 7 dagen, met alleen de token erin.
  `Path=/beheer` houdt het uit verzoeken naar de rest van de site, en het is nog steeds het enige cookie dat de site zet.
  `Secure` geldt ook lokaal: Chrome en Firefox nemen het aan op `localhost`, Safari niet.
- **Alternatieven:** de token zelf bewaren (een gelekte database logt dan in); een ondertekend cookie met een einddatum (niet in te trekken zonder lijst op de server).
- **Later:** zie _Alleen de ontwikkelserver zet het cookie van het beheer zonder Secure_ (1 november 2026): `Secure` geldt niet meer onder `NODE_ENV=development`, omdat Safari het cookie anders niet bewaart op `http://localhost`.
  De rest van deze beslissing blijft.
- **Later:** sinds _Een supporter maakt een account met een schermnaam en een e-mailadres_ (20 november 2026) is `beheer-sessie` niet meer het enige cookie.
  Een supporter met een account krijgt `fans-sessie`, alleen voor de pagina's onder `/fans`.
- **Later:** zie _Het hoofdmenu toont Beheer voor wie ingelogd is, met een teken in `localStorage`_ (2 november 2026): het cookie blijft het enige cookie en gaat nog steeds alleen naar `/beheer`, maar de browser bewaart daarnaast een teken in `localStorage` dat alleen het menu verandert.
- **Later:** zie _Een sessie duurt 9 dagen zonder gebruik en 14 dagen hoe dan ook_ (8 november 2026): de 12 uur en 7 dagen, en het `Max-Age` van 7 dagen, zijn 9 en 14 dagen geworden.
  De rest van deze beslissing blijft.
