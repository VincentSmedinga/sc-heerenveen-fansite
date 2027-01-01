# De poort van acceptatie is een rewrite in de proxy met een kale opmaak

- **Datum:** 1 januari 2027
- **Besluit:** de proxy beslist voor elk verzoek of de bezoeker door mag.
  Zo niet, dan toont ze op hetzelfde adres de uitlegpagina, met status 403.
  Een ander verzoek dan `GET` of `HEAD` beantwoordt ze zelf, zodat er geen server action draait.
  De opmaak van de site ziet aan een header van de proxy dat ze alleen het logo en de pagina toont.
  Het formulier op die pagina stuurt naar een eigen route, niet naar een server action.
- **Hoe:** `apps/site/src/proxy.ts`, met de lijst van open adressen in `apps/site/src/beheer/access.ts`.
  De proxy haalt die header weg van een verzoek van buiten.
  Kan ze de database niet lezen, dan blijft de poort dicht.
- **Waarom:** zo blijft geen pagina, feed of afbeelding per ongeluk open: wat niet in de lijst staat, is dicht.
  Een server action post naar het adres van de pagina, en dat adres is hier elk adres.
- **Nadeel:** de server mag geen loopback-adres als `HOSTNAME` hebben, want dan ziet Next.js de rewrite als een andere site.
  Op de host is dat niet zo.
- **Alternatieven:** een controle in elke pagina en route (één vergeten controle is een lek); doorsturen naar een pagina (het issue vraagt de uitleg op het adres zelf).
