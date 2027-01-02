# `BarChart` kan twee staven naast elkaar op een plek zetten, op één schaal

- **Datum:** 2 december 2026
- **Besluit:** een plek van `BarChart` is een staaf, een paar van twee staven of `null` (#1871).
  De eerste staaf van een paar staat links, de tweede rechts, en ze delen `max`, de lijnen en de grond met de rest van de grafiek.
  - **De vorm:** `bars` neemt `BarChartBar`, `BarChartPair` (een tuple van twee) of `null`.
    Een grafiek zonder paren geeft dezelfde uitvoer als voorheen.
  - **De maten:** een staaf is hoogstens 1,875rem breed, tussen de twee staat 3px en het paar staat in het midden van zijn plek.
    Op een smalle grafiek nemen de staven wat de plek overlaat, met 5px aan elke kant van het paar, en op een brede groeien ze niet verder.
    Op een grafiek van 254 pixels zijn ze 19 pixels breed.
    De waarde boven een staaf is 0,65em, op een brede grafiek 0,7em (10,4 en 11,2 pixels bij een tekst van 16 pixels, en ze groeien mee met de tekst), op één regel en in het midden van de staaf, ook als de waarde breder is dan de staaf.
    Twee waarden van drie cijfers in één paar staan op die breedte 2 pixels van elkaar.
  - **De tekst onder een plek** kan een korte en een lange vorm hebben (`{ long, short }` bij `axis.labelOf` en bij `text` van `axis.labels`).
    De korte, zoals "4+", staat op een smalle grafiek; vanaf 24rem, de breedte van de getallen opzij, staat de lange: "4 of meer".
    Een optioneel getal past op zijn lange tekst.
  - **De sleutel** is `BarChart.Swatch`, een vierkantje in de kleur van een staaf, met de `tone` van die staaf.
    Hij heeft de hoeken en de ruimte van `DonutChart.Swatch`.
  - **De indeling** is `BarChart.WithTable`, met vier kinderen in de volgorde van lezen: de legenda, de `BarChart`, de zin en de tabel.
    Vanaf 40rem staan de legenda en de grafiek links (de grafiek 26rem breed), de tabel rechts ernaast en de zin onder beide; daaronder staan ze onder elkaar.
    Het onderdeel kijkt naar de breedte van de plek waar het staat, niet naar die van het scherm.
- **Waarom:** het uiterlijk is dat van `BarChart`: de grond, het streepje boven elke plek, het stompje bij 0 en de waarden boven de staven.
  Een eigen onderdeel zou dat nog eens bouwen.
  Alleen op één schaal zie je per aantal welke van de twee hoger is.
  De breedte van een staaf volgt de plek en niet het scherm, zoals de rest van de grafiek.
  De kleuren zijn de tonen van `BarChart`, `plain` en `negative`, effen en op 70%: op de kaart haalt groen 3,39:1 in licht en 4,81:1 in donker, en rood 4,22:1 in licht en 4,43:1 in donker.
- **Alternatieven:** een nieuw onderdeel voor gegroepeerde staven; twee losse grafieken op één schaal, waarop per aantal niet te vergelijken is; een eigen schaal per reeks; de indeling met een eigen element per deel (`BarChart.WithTable.Legend` en zo), wat de pagina meer werk geeft voor dezelfde volgorde.
- **Nadeel:** `BarChart.WithTable` leest de plek van zijn kinderen, dus een vijfde kind of een andere volgorde zet het raster in de war.
  Een kop van `DataTable` kan nog geen sleutel hebben; de kaart die dit gebruikt (#1823) lost dat op.
- **Buiten dit besluit:** een patroon naast de kleur (#1875) en de meting van de kleuren in licht en donker (#1874).
- **Later:** zie _In donker zijn de vier vlakken van een kaart vier stappen van hetzelfde blauw_: een verlies neemt in donker 75% van zijn kleur, zodat het ook op de warme kaart 3:1 haalt (3,17:1).
- **Later:** zie _Groene, grijze en rode delen van een balk hebben een letter_ (2 januari 2027): de paren hebben letters onder een onderbroken grondlijn en geen streepjes, en `BarChart.Swatch` kan de letter en het woord tonen.
