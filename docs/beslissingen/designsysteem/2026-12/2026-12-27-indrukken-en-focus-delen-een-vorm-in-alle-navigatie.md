# Indrukken en focus delen één vorm in alle navigatie

- **Datum:** 27 december 2026
- **Besluit:** elk niveau van de navigatie krijgt bij indrukken (`:active`) en met de toetsenbordfocus (`:focus-visible`) een vulling met hoeken van 0,5 rem, de hoeken van een kaart (#2753).
  Het gaat om het hoofdmenu (ook de knop "Meer" en de links daaronder), de balk met subpagina's met de knop aan het eind, de lichte balk van het beheer, de balk "Op deze pagina:" en het menu in de footer.
  - Alleen de focus krijgt een rand, in de focuskleur van nu.
    Bij indrukken is er geen rand.
  - De vulling is op elk niveau een rustige stap van ongeveer 1,3:1 tegen de balk, lichter of donkerder zoals de balk vraagt.
  - De link naar de huidige pagina krijgt geen vulling, alleen de focusrand.
    In "Op deze pagina:" krijgt de link naar de huidige plek haar wel.
  - De oplichting van de browser op een telefoon staat op deze links uit (`-webkit-tap-highlight-color`).
    Andere links en knoppen houden die.
  - In het hoofdmenu en de footer is een link 0,5 rem breder aan beide kanten.
    Een negatieve marge haalt dat weer weg, zodat de woorden niet verschuiven.
- **Waarom:** elk niveau hoort hetzelfde te antwoorden op een vinger of het toetsenbord.
  Een rand zegt "hier staat je toetsenbord", en bij een tik is "gezien" genoeg.
  De hoeken van een kaart zijn zachter dan recht en toch geen pil.
  Twee vlakken over elkaar maken de vulling donkerder en onvoorspelbaar.
  Bij een sterkere vulling komen de rode streep en de focusrand dicht bij hun grens van 3:1.
- **Hoe:** de vullingen zijn tokens in `colour.css`, en de tabel met contrasten noemt ze.
  Op de donkere balken en in de footer is de vulling doorzichtig, zodat ze ook over de strepen van de footer een stap blijft.
  Op de balk zijn de stappen 1,25:1 tot 1,35:1, de tekst haalt 4,5:1 en de focusrand 3:1.
  De test `navigation-fill-contrast.test.ts` rekent dat na.
- **Nadeel:** vanaf 30rem rekent het hoofdmenu bij de laatste link, het forum, een halve rem meer als de rij bijna vol is.
  Het forum gaat dan iets eerder naar een volgende regel.
- **Alternatieven:** de ronde pillen; rechte hoeken; bij indrukken ook een rustige rand in de kleur van de vulling; alleen de oplichting van de browser, die per telefoon verschilt; de vulling ook onder de muis; een rode focusrand, zoals de streep van de huidige pagina, wat de focus twee kleuren op de site geeft.
  Voor de rand breder dan het woord: een schaduw in plaats van een bredere link (de focusrand volgt een schaduw niet).
- **Later:** in het hoofdmenu, de balk met subpagina's, de balk van het beheer en de balk "Op deze pagina:" staat de rand nu binnen de link, in de footer niet; zie _De focusrand in een menubalk staat binnen de link_ (30 december 2026).
- **Later:** op een telefoon (smaller dan 30rem) is een link in het hoofdmenu aan elke kant 0,25rem breder dan zijn woord, zie _Op een telefoon is een link in het hoofdmenu aan elke kant 0,25rem breder dan zijn woord_ (31 december 2026).
