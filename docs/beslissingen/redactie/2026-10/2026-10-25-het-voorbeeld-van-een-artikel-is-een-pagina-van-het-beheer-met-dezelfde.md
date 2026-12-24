# Het voorbeeld van een artikel is een pagina van het beheer, met dezelfde componenten

- **Datum:** 25 oktober 2026
- **Besluit:** `/beheer/artikelen/<nummer>/voorbeeld` toont het artikel met `Article` en `ArticleText`, dezelfde als de pagina van een bezoeker.
  Een concept heeft nog geen datum, dus het voorbeeld toont de dag van vandaag, met een kaart erboven die dat zegt.
  De pagina valt onder `/beheer`: alleen een ingelogde beheerder opent haar, en de proxy geeft haar `noindex` en `no-store`.
  De openbare pagina `/redactie/<adres>` zegt voor een concept "niet gevonden" en verraadt niets, ook niet via het nummer.
- **Waarom:** dezelfde componenten zorgen dat het voorbeeld laat zien wat een bezoeker straks ziet.
  Een voorbeeld op een openbaar adres zou een concept raadbaar maken.
- **Alternatieven:** een voorbeeld op `/redactie/<adres>?voorbeeld=1` voor een ingelogde beheerder (het cookie hoort alleen bij `/beheer`, dus de pagina kan niet weten wie kijkt); een eigen opmaak voor het voorbeeld (het kan dan afwijken).
