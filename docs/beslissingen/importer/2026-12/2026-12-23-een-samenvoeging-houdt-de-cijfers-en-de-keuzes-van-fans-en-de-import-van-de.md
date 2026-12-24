# Een samenvoeging houdt de cijfers en de keuzes van fans, en de import van de Fansite volgt haar

- **Datum:** 23 december 2026
- **Besluit:** verdwijnt bij een samenvoeging een spelersrij, dan gaat alles wat aan die rij hangt naar de rij die blijft (`mergePlayerInto`, #2430).
  - Zijn er voor één wedstrijd en bron twee cijfers, dan blijft dat met de meeste stemmen, en bij evenveel dat van de rij die bleef.
  - Een keuze in Fjouwer houdt haar vier plekken.
    Staat de speler er daarna twee keer in, dan telt hij één keer: voor de punten, voor de tien keer dat je hem kiest en bij de meest gekozen spelers.
  - De linie van de rij die blijft geldt, en zonder linie krijgt zij die van de andere.
  - Beide seizoencijfers gaan mee.
    De site toont er per speler en seizoen één: dat onder de naam van zijn rij, en anders het oudste.
  - De naam van de rij die verdwijnt wordt een schrijfwijze van het profiel, als het een andere volledige naam is.
    Een schrijfwijze die de redactie weghaalde, blijft weg.
  - De import van de oude Fansite zoekt een speler eerst op zijn namen en dan op de schrijfwijzen die gelden.
    Hebben twee namen in de bestanden nu één speler, dan kiest hij het cijfer met de meeste stemmen.
    In een opstelling krijgt alleen de eerste van de twee de speler.
  - Ook de gemiste strafschoppen en de selecties van andere clubs gaan mee met het profiel.
- **Waarom:** bij eerdere samenvoegingen maakte de volgende import de verdwenen naam opnieuw aan, en een cijfer of een keuze ging met de rij verloren.
  Het cijfer met de meeste stemmen zegt het meest, en een fan houdt zo zijn keuze zonder dubbele punten.
- **Alternatieven:** de twee cijfers middelen (fans die op beide stemden tellen dan dubbel); altijd de rij die blijft; de keuze met een dubbele speler verwijderen, of hem twee keer laten tellen; bij het samenvoegen een van de twee seizoencijfers verwijderen (de volgende import zet het terug).
