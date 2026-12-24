# Het forum is een feed met een eigen lezer, en de discussies worden bij elke run vervangen

- **Datum:** 24 oktober 2026
- **Besluit:** het forum is een bron van het soort forum, en het adres van de lijst met discussies in de API is zijn feed.
  De import leest hem met dezelfde fetcher, lock, logboek en gezondheid als de andere feeds.
  Voor een bron van het soort forum gaat het antwoord naar `read-forum.ts` in plaats van naar de lezer van RSS en Atom.
  Na elke run staan in de tabel `discussions` precies de vier nieuwste discussies die aan de regels voldoen, en niets anders.
- **Hoe:** de lezer vraagt 30 discussies, laat die in een tag die we weglaten vallen, sorteert zelf op het moment van het laatste bericht en houdt de nieuwste vier.
  Een vastgezette discussie kan bij Flarum vooraan staan, dus de sortering van het forum is niet genoeg.
  De fetcher accepteert al elk soort antwoord en negeert de sessiecookie van de API, dus hij hoefde niet te veranderen.
  Het adres van een discussie bouwt de lezer uit het adres van de feed, het id, de slug en het nummer van het laatste bericht: een link uit het antwoord vertrouwen we niet.
  De `slug` in het antwoord begint al met het id, dus de lezer zet het id er niet nog eens voor.
  De lezer slaat een discussie met iets mis over en meldt waarom, zoals bij berichten.
  Een discussie in een tag die niet in het antwoord staat, slaat hij ook over, want die tag kon er een zijn die we weglaten.
  Zijn er discussies in het antwoord en kan er geen worden gelezen, dan is dat een fout en blijven de vorige discussies staan: dat wijst eerder op een verandering in de API dan op een leeg forum.
  Het forum vraagt geen `ETag` of `Last-Modified`: een lege database moet na één run discussies hebben, en de lijst is klein.
  Een run vervangt de rijen van het forum in één transactie, dus een lezer ziet nooit een halve lijst.
- **Waarom:** de machinerie bestaat en is getest, en het forum hoort bij `pnpm run import:status` te staan zoals de andere bronnen.
  Geen geschiedenis van titels of namen bewaren was een eis, en vervangen is de eenvoudigste manier.
- **Alternatieven:** een eigen opdracht voor het forum, met een eigen lock en logboek; dat zijn twee plekken om te bewaken.
  Of de discussies bijwerken en oude weghalen op id; dat is meer code, en een titel die het forum wijzigt zou dan niet vanzelf vervangen worden.
- **Later:** zie _Elke kaart op de homepage toont vijf items, uit één gedeelde waarde_: de lezer houdt nu de nieuwste vijf in plaats van vier.
