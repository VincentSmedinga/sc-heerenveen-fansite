# De stap `opstellingen` maakt een verslag per wedstrijd met een opstelling, en het is alleen klaar als de regels het goedkeuren

- **Datum:** 8 november 2026
- **Besluit:** `import:old-site` krijgt na `doelpunten` de stap `opstellingen` (#879).
  Elke wedstrijd met een opstelling in de bestanden (566 van de 671) krijgt een verslag met de bron `Oude fansite`.
  - **Wat erin staat.**
    Een rij in `match_reports` zonder formatie en zonder `saved_by`, een rij in `match_appearances` voor elke speler van beide teams, de wissels, de kaarten en de koppeling van doelpunten en assists aan de spelers.
    Een speler van ons wijst naar zijn rij in `players` van dat seizoen (#878).
    Een speler van de tegenstander heeft alleen een naam.
    `starter` is waar bij minuut erin 0, `captain` is onwaar en het rugnummer is leeg (#871).
    Een wedstrijd zonder opstelling krijgt geen verslag, ook al heeft hij doelpunten.
  - **Klaar of bezig.**
    De stap draait `checkMatchReport` uit `@fansite/shared/match-report` op elk verslag, met de doelpunten zoals de stap `doelpunten` ze bewaarde.
    De status is `klaar` als de regels geen fouten vinden en er niets is weggelaten of twijfelachtig is (zie _Wat het verslag bezig houdt_).
    Anders is hij `bezig`, en de log noemt de reden per wedstrijd.
    `opponent_complete` is waar bij precies 11 beginspelers van de tegenstander.
    Waarom: bezoekers zien alleen een verslag dat klaar is, en alleen dat telt in de cijfers van een speler.
    Een verslag dat de eigen regels niet haalt, mag niet als af in de cijfers komen.
  - **De wissels volgen uit de minuten erin en eruit.**
    Het bestand bewaart per speler de minuut erin en de minuut eruit, niet wie wie verving.
    Wie begint, heeft minuut erin 0.
    Wie later komt, is een invaller op die minuut en vervangt een speler van hetzelfde team die op die minuut eruit gaat, op het veld staat en nog niet is vervangen.
    Zijn er meer kandidaten, dan telt de volgorde in het bestand, want de speelminuten komen dan toch goed uit.
    Een speler die van het veld wordt gestuurd, wordt niet vervangen.
    Het einde van een wedstrijd is minuut 90.
    Na verlenging schreven de oude redacteuren 90, 91, 96 of 120, dus daar is het einde de laatste minuut die iemand van het team speelde.
  - **Wat het verslag bezig houdt, ook als de regels geen fout vinden.**
    Een invaller waarvoor niemand eruit gaat op zijn minuut (21 wedstrijden).
    Een speler die voor het einde eruit gaat zonder invaller en zonder rode of geel-rode kaart (13 wedstrijden).
    Een naam die twee keer in een team staat: de tweede wordt weggelaten (3 wedstrijden).
    Een rode of geel-rode kaart zonder minuut waarvoor de speler ook geen minuut van weggaan heeft: de kaart wordt weggelaten.
    Een speler van ons zonder rij in `players`.
    De spelers en de minuten zijn dan niet te vertrouwen, en een verslag dat er zo uitziet moet de redactie nakijken.
  - **De kaarten.**
    Gebeurtenis 2 is `geel`, 3 is `geel-rood` en 4 is `rood`.
    De minuut 0 van een gele kaart wordt leeg (#872).
    Een rode of geel-rode kaart zonder minuut krijgt de minuut waarop de speler eruit ging in de opstelling.
    Een kaart voor iemand die niet in de opstelling staat, zoals de trainer (`foppe.dehaan`), wordt weggelaten en staat in de log.
    Een tweede kaart van dezelfde soort voor dezelfde speler wordt weggelaten en staat in de log.
    Een geel-rode kaart voor een speler zonder gele kaart in die wedstrijd krijgt een gele kaart zonder minuut (#900, zie de regel **Later** onder deze beslissing).
  - **Doelpunten en assists.**
    Een scorer van ons wordt gevonden via zijn code, een speler van de tegenstander en een assist via de naam.
    Een naam telt als dezelfde zonder accenten, hoofdletters en leestekens (`Andre` en `André`).
    Een assist die niet bij een speler van het team van de scorer past, bij een strafschop of een eigen doelpunt hoort, of van de scorer zelf is, blijft leeg en staat in de log.
  - **De bron en de redactie gaan voor.**
    De stap raakt alleen wedstrijden met de bron `oude-fansite`.
    Een wedstrijd met een verslag dat de redactie opsloeg (`match_reports.saved_by`) of doelpunten die zij invulde (`match_edits.goals_edited`) blijft zoals hij is.
  - **Een tweede run verandert niets.**
    Een speler wordt op zijn plaats bijgewerkt, gevonden op team en naam.
    De wissels en de kaarten staan nergens aan vast, dus een verschil vervangt ze als geheel.
- **Waarom:** het verslag bewaart geen minuten per speler maar wissels en kaarten, en 1.098 van de 1.127 teams per wedstrijd kloppen al op aantal.
  Een verslag dat twijfelachtig is, moet bezig blijven, want de cijfers van een speler worden daaruit berekend.
- **Alternatieven:** alle verslagen klaar zetten (ongecontroleerde cijfers) of alleen goede verslagen aanmaken (verlies van wat wel klopt).
  De minuten per speler bewaren (twee plekken die uit elkaar kunnen lopen).
  Bij een geel-rode kaart zonder gele kaart de eerste gele kaart verzinnen, met een lege minuut: 35 verslagen worden dan klaar, want de oude fansite schreef een geel-rode kaart als één kaart.
  Dat is een gevolgtrekking en geen feit uit het bestand, en het verhoogt het aantal gele kaarten van die spelers.
  Daarom blijven die 35 bezig tot de eigenaar het wil; het is een kleine wijziging in `deriveCards`.
- **Later:** op 8 november 2026 koos de projecteigenaar om de ontbrekende gele kaart toch af te leiden (#900).
  Een speler met een geel-rode kaart en zonder gele kaart in dezelfde wedstrijd krijgt een gele kaart zonder minuut, vlak voor zijn geel-rode kaart; heeft hij al een gele kaart, dan verandert er niets.
  De log noemt het per wedstrijd, en het controleverslag zet het onder _Kaarten die de import oversloeg of afleidde_.
  Het zijn 36 gele kaarten in 35 verslagen; 31 daarvan gingen van `bezig` naar `klaar`, want de andere 4 houden een andere reden (een invaller zonder speler die eruit gaat).
  De spelers in die verslagen hebben nu één gele kaart meer in de cijfers, en die verslagen komen voor het eerst in de cijfers.
- **Later:** zie _De formatie van onze ploeg wordt afgeleid uit de linie van de oude fansite, alleen als de volgorde en de lijnen het eens zijn_ (8 november 2026): een verslag zonder formatie is er niet meer.
  Een verslag waarvan volgorde en lijnen kloppen krijgt een formatie voor onze ploeg, en een tweede run volgt een andere afleiding ook naar leeg.
- **Later:** zie _De import kiest niet wie eruit gaat als het archief het niet zegt, en een correctielijst vult het aan_.
  De volgorde in het bestand telt nog bij meer kandidaten vóór het einde van de wedstrijd, en bij evenveel kandidaten als invallers op het einde.
- **Later:** zie _De importer van het archief houdt de rij van een speler, ook als zijn naam anders gespeld is_ (4 december 2026): een speler van ons wordt eerst op zijn rij in `players` gevonden, en pas dan op team en naam.
