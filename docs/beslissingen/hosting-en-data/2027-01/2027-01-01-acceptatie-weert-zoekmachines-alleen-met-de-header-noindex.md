# Acceptatie weert zoekmachines alleen met de header noindex

- **Datum:** 1 januari 2027
- **Besluit:** waar de site niet gevonden mag worden, stuurt elk antwoord `X-Robots-Tag: noindex, nofollow`, en weigert `robots.txt` niet meer alles (#3037).
  Het weigert daar alleen `/beheer` en noemt geen sitemap.
  Dat geldt voor `local`, voor acceptatie en voor productie met `NOINDEX=on`.
- **Waarom:** een zoekmachine moet de pagina kunnen lezen om de `noindex` te zien, zoals bij Storybook (25 oktober 2026).
  Met `Disallow: /` kan een gelinkt adres kaal in de resultaten komen.
- **Nadeel:** crawlers laden pagina's op de host.
- **Alternatieven:** beide houden en een kale vermelding accepteren.
- **Later:** op acceptatie krijgt een crawler nu de uitlegpagina, met dezelfde header (#302); zie _De poort van acceptatie is een rewrite in de proxy met een kale opmaak_ (1 januari 2027).
