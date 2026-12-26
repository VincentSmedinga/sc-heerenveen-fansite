# Kolommen achter "Toon meer" en de knop Toon van de seizoenkiezer zijn meteen weg

- **Datum:** 26 december 2026
- **Besluit:** waar JavaScript aanstaat (`@media (scripting: enabled)`), ziet een pagina er bij het eerste beeld uit zoals nadat het script heeft gedraaid (#2627).
  - `DataTable.More` stuurt de knop mee van de server.
    De CSS verbergt de kolommen meteen en houdt de plaats van de knop vrij, maar de knop is onzichtbaar tot hij werkt (`visibility: hidden`).
    Zonder JavaScript staan alle kolommen er en is er geen knop.
  - De seizoenkiezer verbergt de knop "Toon" en het zicht op het label al vanaf het eerste beeld.
  - Een kop die na het script een sorteerknop wordt, is meteen minstens zo breed als die knop (1,5rem).
- **Waarom:** een link naar een kaart springt voordat het script draait.
  Werd de pagina daarna korter, dan kwam de link te ver uit.
  De seizoenkiezer en de sorteerknoppen horen erbij omdat ze op dezelfde pagina's de hoogte veranderden.
- **Alternatieven:** na het laden opnieuw naar het anker scrollen (de pagina verspringt zichtbaar); de kolommen ook zonder JavaScript verbergen (dan zijn ze daar niet te bereiken).
- **Nadeel:** komt het script niet aan terwijl JavaScript aanstaat, dan zijn de verborgen kolommen en de knop "Toon" niet te bereiken.
  Een browser die `scripting` niet kent, gedraagt zich zoals voorheen.
