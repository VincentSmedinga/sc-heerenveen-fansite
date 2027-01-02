# `OutcomeBar` wordt `SplitBar`, een balk in delen die zijn getallen kan tonen

- **Datum:** 4 december 2026
- **Besluit:** `OutcomeBar` is vervangen door het algemene onderdeel `SplitBar`: een lijst van delen, elk met een aantal en een toon (#1880).
  Alles wat `OutcomeBar` gebruikte, gebruikt nu `SplitBar`: `OutcomeLine`, `PredictionCrowd`, de kaart met de uitslagen van een speler en de onderlinge uitslagen in de Voorbeschouwing.
  - **Tonen:** de tonen van een grafiek (`positive`, `neutral` en `negative`, uit `chart.css`) en vier voor hoe een speler speelde: `whole`, `substituted`, `came-on` en `sent-off`.
    Die vier zijn één blauw, het sterkst voor de meeste speeltijd, en het rood van een rode kaart.
    Ze hebben eigen rol-tokens: `--hf-colour-appearance-whole` (blauw 900 in licht, 100 in donker), `-substituted` (700 en 300), `-came-on` (500 en 400) en `-sent-off`, dat `--hf-colour-card-red` is.
    Er is geen nieuwe stap in de reeksen.
  - **Met getallen** (`numbers`): elk deel toont zijn aantal, vet en in de kleine tekst, en heeft de volle kleur van zijn toon.
    Het getal heeft `--hf-colour-text-on-part` (wit in licht, blauw 950 in donker) en haalt 4,5:1 op elk deel; op de mengkleur van 70% haalde wit in licht maar 3,4:1 tot 4,4:1.
    De balk is dan dikker dan de dikke balk: de regel van de kleine tekst en een beetje ruimte erboven en eronder.
    Een deel is minstens zo breed als zijn getal en wat ruimte aan beide kanten, dus de balk geeft de verhouding niet altijd precies weer.
  - **Zonder getallen** is de balk zoals `OutcomeBar` was: de sterkte van de toon (70% of 80%) en geen kleinste breedte.
  - **Legenda:** `SplitBar.Legend` zet onder de balk een vlakje in de volle kleur en een woord voor elk deel dat er is.
    De balk en de legenda zijn versiering en verborgen voor een schermlezer; de pagina zegt de aantallen in een zin.
  - **Geforceerde kleuren:** elk deel wordt `CanvasText`, en het getal `Canvas`.
- **Waarom:** Hoe hij speelde heeft vier delen en eigen kleuren nodig, en een balk met getallen is in één blik te lezen.
  Eén onderdeel houdt de balken van de site gelijk.
  De afwijking van de verhouding is gemeten op de kopie van acceptatie van 25 november 2026: de gemiddelde speler klopt precies, en alleen een lange loopbaan met bijna alleen hele wedstrijden en een paar kleine delen wijkt veel af.
  Het blauw van Ingevallen blijft blauw 500 in licht: blauw 400 haalt maar 2,7:1 op het zachte vlak.
- **Alternatieven:** een eigen onderdeel naast `OutcomeBar`; meer props op `OutcomeBar`; de namen `StackedBar` en `PartsBar`; blauw voor een start en zand voor invallen (zand lijkt op het grijs van gelijk in de kaart erboven); de getallen alleen in de zin.
- **Later:** sinds 23 december 2026 heeft `-sent-off` in donker een eigen waarde, rood 400 (#2470); zie _De rode kaart is in donker donkerrood, en "rood" vervalt_.
- **Later:** in licht zijn de drie blauwen lichter en heeft Ingevallen een donker getal (_De delen van een speler zijn in licht een tint lichter, en Ingevallen heeft een donker getal_, 23 december 2026).
- **Later:** zie _De blauwen voor speeltijd zijn in licht een stap donkerder_ (26 december 2026): de drie blauwen zijn in licht weer 900, 700 en 500, met een wit getal.
- **Later:** zie _De grijze staaf staat in licht op volle sterkte_ (26 december 2026): een deel zonder getallen van een gelijkspel neemt in licht zijn hele kleur.
- **Later:** zie _Groene, grijze en rode delen van een balk hebben een letter_ (2 januari 2027): het vlakje van `SplitBar.Legend` heeft de letter van het deel, en het woord de kleur van de uitslag.
