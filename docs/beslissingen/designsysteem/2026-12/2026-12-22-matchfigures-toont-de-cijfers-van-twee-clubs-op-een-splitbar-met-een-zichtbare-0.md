# `MatchFigures` toont de cijfers van twee clubs, op een `SplitBar` met een zichtbare 0

- **Datum:** 22 december 2026
- **Besluit:** een nieuw onderdeel `MatchFigures` toont de cijfers van een wedstrijd: boven de rijen de twee clubs met een vlak in hun kleur, en per cijfer het label gecentreerd boven één `SplitBar` met getallen (#2345).
  Een schermlezer krijgt een tabel met het onderschrift "Cijfers van de wedstrijd", het label als rijkop en de naam van elke club als kolomkop; de balken en de clubs erboven zijn versiering (`aria-hidden`).
  Het onderdeel heeft geen kop en geen kaart: de pagina zet het in een `Card`.
  - **`SplitBar` krijgt `showEmpty`:** een deel van 0 blijft dan staan als lege balk met een rand van 1 pixel in de kleur van de toon, met zijn getal erin in de kleur van de tekst.
    Zijn alle delen 0, dan zijn ze even lang.
    Zonder de instelling verandert niets: elk bestaand gebruik ziet er hetzelfde uit.
  - **`SplitBar` krijgt twee tonen,** `ours` en `theirs`, en een `text` per deel: wat het deel toont in plaats van zijn aantal (`62%`, `1,8`).
    sc Heerenveen is altijd blauw en de tegenstander altijd grijs, thuis en uit.
  - **Tokens:** `--hf-colour-club-ours` (blue-700, in donker blue-400) en `--hf-colour-club-theirs` (grey-600, in donker grey-300), met `--hf-colour-text-on-part` voor het getal.
    Het getal haalt 4,5:1 op zijn deel: ours 9,3 licht en 6,1 donker, theirs 6,4 licht en 10,9 donker.
    Het deel haalt 3:1 tegen elke kaart: de laagste waarden zijn ours op de warme kaart in donker (3,1) en theirs op de warme kaart in licht (5,3).
    Het getal van een leeg deel staat in de kleur van de tekst, 8,8:1 of meer op elke kaart.
    Een test in `MatchFigures.test.tsx` meet het.
- **Waarom:** één balk in het designsysteem, en een paar van twee getallen toont met een weggelaten 0 maar één getal.
  De kleur is nooit het enige teken: elk getal staat in zijn deel en een groter getal is niet alleen een langer deel.
- **Alternatieven:** een eigen balk voor de kaart (twee balken die op elkaar lijken); de donkere kleuren van het ontwerp (#c8c3b6) als aparte waarde (de schaal heeft grey-300, die dichtbij ligt en een token is).
- **Later:** zie _In geforceerde kleuren onderscheidt `MatchFigures` de clubs met een zware en een dunne rand_ en _`MatchFigures` houdt clubnamen heel en een label bij zijn balk_ (23 december 2026, #2464).
- **Later:** zie _De pagina van een wedstrijd heeft meer lucht, een lichter grijs en kleinere uitslagen_ (23 december 2026, #2476): `--hf-colour-club-theirs` is in licht de nieuwe tint grey-550 (`#77726a`).
  Wit haalt er 4,77:1 op, en het deel 3,9:1 of meer tegen elke kaart.
- **Later:** zie _Thuis en uit toont per cijfer een balk_ (26 december 2026, #2690) in `redactie/`: `MatchFigures` toont ook onze cijfers thuis en uit.
  Het onderschrift is in te stellen (`caption`), en een getal kan een gemiddelde met twee decimalen zijn (`average`).
- **Later:** zie _Uit is zand, en neutraal terrein is grijs en staat in het midden_ (30 december 2026): `MatchFigures` kan een derde kant in het midden tonen (`neutral`), en `SplitBar` heeft de toon `away`.
