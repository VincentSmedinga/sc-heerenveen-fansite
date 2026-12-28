# Tekst breekt af volgens één basis, met een koppelteken alleen op een telefoon met grote tekst

- **Datum:** 6 december 2026
- **Besluit:** één regel in de basislaag laat alle tekst in een venster smaller dan 20em afbreken met een koppelteken, alleen in een woord van minstens 6 letters met minstens 3 aan elke kant (#1960).
  Bij 20em of breder breekt een te lang woord zonder koppelteken af, zoals _Met grote tekst breken koppen, de balk Op deze pagina, lange woorden, korte regels en zoekvelden af_ vastlegt.
  Namen van spelers en clubs, e-mailadressen en URL's krijgen nooit een koppelteken.
  Uitslagen, getallen, seizoenen en tijden breken nooit binnen zichzelf af.
  Een eigen regel in een component blijft alleen waar de basis niet volstaat, met de reden erbij.
- **Waarom:** met grote tekst op een telefoon brak hetzelfde soort woord op drie manieren af, of helemaal niet.
  Een koppelteken leest beter dan een woord dat bij een willekeurige letter breekt.
  Een grens van 10 letters liet "UITSLAGEN" zonder koppelteken afbreken, met de N alleen op een regel.
  Met 6 letters gebeurt dat niet, en koppen en tekst houden één grens.
  Een browser zet ook een koppelteken in een woord dat op de volgende regel had gepast, dus met koppeltekens op elk formaat zou tekst met gewone grootte er anders uitzien.
  Nederlandse lettergrepen breken een buitenlandse naam vaak verkeerd af.
  Een uitslag als "0–" en "0" op twee regels leest als iets anders.
- **Alternatieven:** koppeltekens bij elke tekstgrootte (dan verandert veel tekst die nu goed staat); alleen de basis toevoegen en de eigen regels laten staan (dan blijven de afbrekingen zonder koppelteken); alle eigen regels weghalen (dan kan een rij naast iets anders niet smaller worden en schuift de pagina opzij); de basis en het opruimen in twee pull requests (dan is de site tussendoor niet consequent).
- **Keuzes bij het bouwen:**
  - De regel staat op `body` in `body.css`, en alles erft hem.
    `heading.css` heeft geen eigen koppeltekens meer.
    De pagina's `offline.html` en `storing.html` zetten dezelfde regel nu ook op `body`.
  - Wat geen koppelteken krijgt, zet `hyphens: manual`.
    Een datum of tijd (`time`) doet dat in de basislaag.
    Een `mailto:`-link en een link waarvan de tekst een adres is, doen het in `link.css`.
    `Link` geeft een link waarvan de tekst een adres is zelf de klasse `hf-link-address`; een `mailto:`-link vindt `link.css` aan zijn `href`.
    De namen doen het bij hun component: `PlayerName`, de clubs en de doelpuntenmakers in `Match` en `MatchHeader`, de clubs in `MatchNeighbours`, `MatchPenaltySeries`, `MatchPitch`, `OnThisDay`, `RoundResults`, `ScoreGrid` en `StandoutResultsTable`, de namen in `Winner` en `WinnerList`, en een link of land in een rijkop van `DataTable`.
  - Een `time` breekt ook niet binnen een woord (`overflow-wrap: normal`), zodat "2019/20" en "21:00" heel blijven.
    Uitslagen en seizoenen in tabellen en wedstrijden stonden al op één regel, met `white-space: nowrap`.
  - `overflow-wrap: anywhere` is weg waar de breedte van het vak niet van zijn langste woord afhangt, zoals in een kolom van `minmax(0, 1fr)`.
    Het blijft waar tekst naast iets anders smaller moet kunnen worden dan zijn langste woord, zoals naast een vinkje, een pictogram, een schakelaar of een minuut, of waar een vak zo breed is als zijn tekst, zoals de pil met de uitkomst in `MatchHeader`.
    Een commentaar zegt waarom.
  - Rijkoppen van `DataTable` die geen naam zijn, het veld (`pitch-player.css` en `pitch-sketch.css`) en de open lijst van `Select` houden hun eigen regels, zoals hun beslissingen zeggen.
  - Een adres in lopende tekst dat geen link is, heeft geen eigen element en volgt de basis.
    Chromium breekt zo'n adres op een telefoon met grote tekst met een koppelteken af, zoals "omrop-fryslan".
    Een adres dat de redactie typt, is bijna altijd een link.
- **Later:** zie _Een rij van een tabel om in te vullen kan op één regel staan_ (19 december 2026): de kolomnamen boven zo'n tabel hebben bij elke breedte hun eigen koppeltekens, omdat de basis niet volstaat boven een smalle kolom.
- **Later:** sinds 28 december 2026 breekt een kaarttitel ook met een koppelteken als de kaart smaller is dan 12em; zie _Een kaarttitel breekt bij grote tekst met een koppelteken, ook als het venster niet telt als smal_ (#2799).
- **Later:** sinds 28 december 2026 breken namen in een wedstrijdregel bij grote tekst op een telefoon wel met een koppelteken af; zie _Bij grote tekst op een telefoon breekt een naam in een wedstrijdregel met een koppelteken_ (#2823).
