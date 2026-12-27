# De trainers van een seizoen staan in een kaart met het sterke blauwe vlak onder de stand, met een regel per trainer

- **Datum:** 30 oktober 2026
- **Besluit:** de seizoenspagina (`/wedstrijden` en `/wedstrijden/JJJJ-JJ`) toont de hoofdtrainer(s) in een kaart met het sterke vlak van het designsysteem (`surface="strong"`, licht blauw in licht en donker blauw in donker, zoals "Ben je zelf een bron?" op `/bronnen`) in de zijbalk, direct onder de stand.
  De tekst, de namen, de kolom met de dag en "(interim)" gebruiken de gewone tekstkleuren, die op dit vlak minstens 4,5:1 halen: 13,7:1 voor de tekst en 5,3:1 voor de dag en "(interim)" in licht, en 11,7:1 en 8,4:1 in donker.
  De kop is "Hoofdtrainer" bij één trainer en "Hoofdtrainers" bij meer, een `h2`, met altijd het anker `#hoofdtrainer`.
  Elke trainer is een regel van het nieuwe patroon `ShortStaff`, in dezelfde vorm als een `ShortMatch`.
  De naam staat als die van een speler (`PlayerName`): de voornaam in het normale gewicht, de achternaam in het sterkere, en "(interim)" erachter in het normale gewicht.
  De kaart staat ook als link in de balk "Op deze pagina:", na Stand of Eindstand.
  Een seizoen zonder trainer in de tabel heeft de kaart en de link niet.
- **Welke trainers en in welke volgorde:** alle trainers die zeker een dag van het seizoen in dienst waren (zie _Een maand of jaar telt als "ergens in"…_), op volgorde van begin.
  - Een seizoen met één trainer toont alleen zijn naam, zonder "hele seizoen".
  - Bij meer trainers heeft elke trainer behalve de laatste "tot 14 mrt 2026", de dag waarop hij stopte, en de laatste "vanaf 1 sep 2025", de dag waarop hij begon (`coachPeriods` in `src/match-format.ts`).
    Een trainer die in het midden begon en stopte, heeft dus alleen zijn "tot".
  - Een datum die alleen als maand of jaar bekend is, staat zo ("tot mrt 2026", "vanaf 2024").
    De dag staat in de Nederlandse korte notatie, "14 mrt 2026".
- **Bron:** de kaart heeft geen bronvermelding van zichzelf en de namen zijn geen links naar Wikipedia.
  De bron staat al onderaan de pagina, en een korte bronvermelding in elke kaart is te veel (de projecteigenaar, 30 oktober 2026).
  De kolom `wikipedia_page` blijft in de tabel, voor de pagina van een wedstrijd (#108) of een latere link.
- **Waarom:** de eerste versie, een regel boven de kaarten, viel te veel op voor een feit dat een bezoeker zelden zoekt.
  Een kaart onder de stand hoort bij de andere kaarten, en een lijst zegt per trainer wanneer hij begon of stopte zonder dat een zin de volgorde hoeft uit te leggen.
  De regel hergebruikt de klassen van `ShortMatch` (`ShortStaff` voegt alleen een bredere kolom toe voor de tekst vooraan), en de naam hergebruikt `PlayerName`, zodat de lijst er hetzelfde uitziet als bij de spelers.
  Het anker is voor één en meer trainers gelijk, zodat een link niet breekt als een seizoen er een tweede trainer bij krijgt.
  Het sterke vlak is de keuze van de projecteigenaar (30 oktober 2026): de kaart valt er tussen de witte en zachte kaarten op, zonder dat hij zwaarder weegt dan de stand.
  Er is geen eigen kleur voor het vlak nodig, want de tokens voor tekst en secundaire tekst zijn voor dit vlak gekozen.
- **Alternatieven:** een regel boven de kaarten (viel te veel op).
  "hele seizoen" bij de enige trainer (de naam zegt het al).
  Een "van … tot …" bij elke trainer (de regel wordt lang, en de dag van het begin van een trainer is de dag van het einde van de vorige).
  Een eigen lijstregel met eigen CSS (dubbel werk, en de twee lijsten gaan dan uit elkaar lopen).
- **Later:** zie _De kaart met de uitslagen staat op Wedstrijden en telt dezelfde wedstrijden als Uitslagen_ (2 november 2026): de kaart "Hoe vaak welke uitslag" staat tussen de stand en de hoofdtrainer, dus Hoofdtrainer is de laatste kaart van de zijbalk en de link staat na die van Hoe vaak welke uitslag.
- **Later:** op 9 november 2026 (#992) staan de trainers in de kaart Verloop op de ranglijst, met rondes en plekken in plaats van datums; waar die kaart staat, vervalt deze kaart en haar link.
  Zie _De kaart Verloop op de ranglijst toont de hoofdtrainers, en de kaart Hoofdtrainer vervalt daar_.
- **Later:** zie _Een stadion toont seizoenen, en een dag alleen als het beheer die kent_ (4 november 2026) in `site/`: de kolom met de periode van `ShortStaff` is 9,5 in plaats van 8,5 rem, zodat een periode van twee seizoenen erin past.
- **Later:** "Ben je zelf een bron?" is geen sterke kaart meer, maar warm (#2597; zie _De twee kaarten over contact op Onze bronnen zijn warm_ in `site/`, 25 december 2026).
- **Later:** zie _Wedstrijden heeft geen kaart Hoofdtrainer meer_.
