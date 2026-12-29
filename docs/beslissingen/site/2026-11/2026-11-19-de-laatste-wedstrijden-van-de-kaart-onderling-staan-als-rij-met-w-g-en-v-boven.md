# De laatste wedstrijden van de kaart Onderling staan als rij met W, G en V boven de lijst

- **Datum:** 19 november 2026
- **Besluit:** op de kaart "Onderling in <plaats>" van de Voorbeschouwing staat in plaats van de kop "De laatste vijf daar" een `MarkRow` met de uitslagen van dezelfde wedstrijden (#1437).
  - **De rij** gebruikt `markOf` en `letterOf` zoals de kaart Vorm en loopt van oud naar nieuw: de oudste wedstrijd links, de nieuwste rechts.
    De lijst met `Match` eronder blijft van nieuw naar oud en heeft een naam voor een schermlezer die dat zegt ("De laatste wedstrijden daar, de nieuwste eerst").
  - **De titel van de rij** houdt het aantal: "De laatste vijf daar", en "twee", "drie", "vier" of "De laatste daar" bij minder wedstrijden.
    Een schermlezer hoort dus welke wedstrijden het zijn ("De laatste vijf daar: winst, verlies, …"), zodat er niets verloren gaat doordat de kop weg is.
  - **De koppen** blijven in orde: het niveau 2 van de kaart en daarna de regel met het aantal als niveau 3.
    De kop met het uiterlijk van niveau 4 was een kop van niveau 3 en is weg, dus er komt geen sprong in de koppen.
  - **De twee feiten** onder de lijst, "Laatste zege daar" en "Grootste zege daar", staan los van de lijst: er zit de grote stap ruimte tussen (`hf-space-end-l` op de lijst), en ze staan naast elkaar in twee kolommen van een `DescriptionList`, elke term boven zijn waarde.
    De lijst is niet meer `stacked`, want die zet de paren onder elkaar met lijnen; de gewone vorm zet ze in kolommen die op een smalle kaart onder elkaar komen.
    Het designsysteem had die vorm al, dus er komt geen nieuwe variant bij.
- **Waarom:** de projecteigenaar wil in één oogopslag zien hoe het daar ging, zoals bij Vorm.
  Een rij die overal van oud naar nieuw loopt, leest overal hetzelfde.
- **Alternatieven:** de rij van nieuw naar oud, passend bij de lijst maar anders dan Vorm en de rij op de pagina van een club; een korte titel zoals "Daar", die niet zegt hoeveel wedstrijden het zijn.
- **Later:** vervangt in _De Voorbeschouwing toont de onderlinge wedstrijden in een kaart die de plaats van het veld noemt_ (16 november 2026) de kop "De laatste vijf daar" boven de laatste wedstrijden.
- **Later:** zie _`Match` als de wedstrijd het onderwerp is, `ShortMatch` als hij zegt waar iets vandaan komt_ (28 december 2026): de lijst onder de rij toont `ShortMatch` in plaats van `Match`.
- **Later:** zie _De Voorbeschouwing toont de kleine kaart Onderling, met alle duels_ (29 december 2026): de rij en de lijst zijn weg.
