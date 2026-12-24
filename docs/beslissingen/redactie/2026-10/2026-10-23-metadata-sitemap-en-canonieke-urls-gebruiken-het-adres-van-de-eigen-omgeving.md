# Metadata, sitemap en canonieke URL's gebruiken het adres van de eigen omgeving

- **Datum:** 23 oktober 2026
- **Besluit:** de canonieke URL's, `og:url`, `og:image` en `/sitemap.xml` beginnen met het adres van de omgeving waar de site draait (`originOf()`), niet alleen met dat van productie.
  `robots.txt` verwijst alleen op productie naar de sitemap.
  Op acceptatie en lokaal blijft hij alles weigeren, zonder verwijzing.
- **Waarom:** de rooktest kan het dan op acceptatie controleren, en de code is op productie dezelfde.
- **Alternatieven:** alleen op productie een sitemap en canonieke URL's; dat laat de code ongetest tot de lancering.
- **Hoe:** de pagina's staan in `apps/site/src/pages.ts`, met hun beschrijving.
  De sitemap, de metadata en de rooktest lezen die lijst.
  `sitemap.test.ts` faalt als er een `page.tsx` in `src/app` staat die niet in de lijst staat en niet in de lijst met uitzonderingen in die test.
  Alle vier de pagina's zijn nu `force-dynamic`: `originOf()` leest `SITE_ENV` als de server draait, en Next.js zou het adres van de build in een statische pagina zetten.
  Voor Over ons en Wat is er nieuw maakt dat niets uit voor bezoekers, want de pagina's zijn klein en de versies komen nog steeds uit de build.
  De sitemap bevat alleen `loc`: geen `lastmod`, `changefreq` of `priority`.
- **Later:** de pagina heet nu Updates en staat op `/updates`; zie _De pagina Wat is er nieuw heet Updates, op `/updates`_.
- **Later:** de sitemap heeft ook een regel voor elk gepubliceerd artikel van de redactie, uit de database; zie _Een artikel is gepubliceerd als `published_at` gevuld is en niet na nu ligt_.
  Alleen de lijst met pagina's in `pages.ts` blijft de lijst van vaste pagina's.
