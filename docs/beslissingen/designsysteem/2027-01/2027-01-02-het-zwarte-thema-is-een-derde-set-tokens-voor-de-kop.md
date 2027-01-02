# Het zwarte thema is een derde set tokens voor de kop

- **Datum:** 2 januari 2027
- **Besluit:** `Page` heeft `appearance="black"`, dat dezelfde delen zwart maakt als `acceptance` rood (#3081).
  - De kop en het hoofdmenu zijn `grey-950` en de balk met subpagina's `grey-900`, in licht en in donker.
  - Het pictogram van de ronde knoppen is `grey-400`, met een vulling en rand van `grey-200`.
  - Tekst, focusrand, logo en de rode streep onder de huidige pagina houden hun kleur.
- **Waarom:** alleen de bovenkant van de site verandert, en dat is klein genoeg om zonder ontwerp te doen.
  Op `grey-950` haalt de tekst van het menu 12,8:1, de focusrand 9,5:1, het pictogram 7,5:1 en de streep 6,4:1.
- **Gevolg:** in donker scheelt de zwarte kop weinig in helderheid met de donkerblauwe pagina (1,04:1): alleen de tint scheidt ze.
- **Alternatieven:**
  - Puur zwart (`#000000`), dat niet in de schaal staat.
  - Ook links, knoppen en kaarten zonder blauw.
    Dat is veel meer werk en vraagt eerst een ontwerp.
