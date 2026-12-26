# De kaart Hoe hij speelde toont per seizoen een balkje per wedstrijd

- **Datum:** 7 december 2026
- **Besluit:** de kaart Hoe hij speelde krijgt onder de `SplitBar` een rij per seizoen met een balkje per wedstrijd van de club (#2008).
  De hoogte is zijn aantal minuten en de kleur hoe hij speelde.
  De volgorde in de kaart is: de kop, de `SplitBar` met de aantallen, het kleine label "Per wedstrijd", de rijen, de legenda, de zin, de regel over de dekking en een gesloten uitklapper "In cijfers per seizoen".
  - **De rijen:** een rij per seizoen, het oudste boven, met een plaats per gespeelde wedstrijd van de club, op datum, in de competities van de schakelaar.
    Het onderdeel is `MatchBars` uit het designsysteem (#2007), en `howPerMatchOf` in `apps/site/src/player-charts.ts` maakt de rijen.
  - **De hoogte:** zijn minuten uit `minutesPlayed`, gedeeld door de lengte van de wedstrijd: 90 minuten, of 120 met verlenging.
    De hele wedstrijd is een vol balkje.
  - **De kleur:** de regel van de `SplitBar` (`playedHow`): Ingevallen, dan Weggestuurd, dan Gewisseld, anders De hele wedstrijd.
    Een invaller die werd weggestuurd, telt als Ingevallen, met zijn minuten van invallen tot de rode kaart.
  - **Niet gespeeld:** een lege plaats op de grondlijn, voor de bank en voor niet in de selectie.
  - **Geen opstelling:** een gearceerde plaats, voor een wedstrijd zonder verslag dat `klaar` is.
  - **Een seizoen zonder opstellingen** (bron `none` of `wikipedia`) krijgt de rij "geen opstellingen", alleen na een seizoen met opstellingen.
  - **De breedte:** alle rijen hebben zoveel plaatsen als zijn langste seizoen in de keuze.
    Bij Alles en Eredivisie zijn dat er minstens 34, bij Play-offs, Beker en Europa minstens 12.
  - **Met een keuze van competitie** krijgt een seizoen zonder wedstrijd van de club in die competitie geen rij.
  - **De legenda** staat onder de rijen en geldt ook voor de `SplitBar`.
    Niet gespeeld en Geen opstelling staan er alleen als de rijen ze hebben, en Weggestuurd alleen als het gebeurde.
  - **De tabel:** de uitklapper heeft een tabel met de kolommen Seizoen, H, Gw, In en Wg, het oudste seizoen boven en onderaan het totaal, dat gelijk is aan de `SplitBar`.
    Alleen seizoenen met opstellingen staan erin, met de aantallen van `playedHow`.
    Minuten staan er niet in: die staan al in de tabel Per seizoen.
  - **De gegevens:** een nieuwe vraag aan de database leest de gespeelde wedstrijden van de club in de seizoenen van de speler, met de competitie, de datum, de verlenging en of het verslag `klaar` is (`clubMatches` in `readPlayerSeasonFacts`).
    De minuten per wedstrijd komen uit de bestaande telling, die nu ook het nummer van de wedstrijd bewaart.
- **Waarom:** de loopbaan in één blik: wanneer hij vaste basisspeler was, invaller of er niet bij.
  De kaart blijft over zijn hele loopbaan gaan en volgt de schakelaar, zoals de `SplitBar`.
  De bank en niet in de selectie zijn één soort plaats, omdat de oude seizoenen de bank bijna nooit hebben: die staat pas vanaf 2025/26 vast in de verslagen.
  Bij verlenging telt de lengte van de wedstrijd, zodat een wissel na 90 minuten niet als een hele wedstrijd oogt.
  Bij Beker en Europa krijgen de balkjes hoogstens ongeveer drie keer de gewone breedte, zodat een paar wedstrijden geen dikke blokken worden.
- **Alternatieven:** even grote blokjes met alleen een kleur, zonder minuten; een balkje dat bij een basisplaats op de grond staat en bij invallen van boven hangt (leest zonder kleur, maar moet je leren); één seizoen met een keuze van seizoen (een nieuwe knop en een andere reikwijdte dan de `SplitBar`); de rijen in plaats van de `SplitBar`; een eigen teken voor een invaller die op de bank bleef; altijd 90 minuten als vol balkje; altijd minstens 34 plaatsen, ook bij Beker en Europa; een lege rij voor een seizoen zonder wedstrijd in de keuze; de naam "Hoe hij speelde per seizoen" voor de uitklapper.
- **Keuzes bij het bouwen:**
  - Gewisseld en Ingevallen zijn de kolommen van `tableColumns`, met hun pictogram en hun woord in de legenda, zoals in elke tabel van de site.
    `tableColumns` heeft geen kolom voor De hele wedstrijd en Weggestuurd, dus die zijn de letters H en Wg.
    De regel onder de tabel noemt eerst de pictogrammen met hun woord, en dan H en Wg met hun woorden.
  - Een seizoen met een deel van de opstellingen krijgt in de tabel een sterretje, met de voetnoot "Telt alleen de wedstrijden met een opstelling."
    Zo noemt de regel geen lange rij seizoenen bij een speler uit de jaren negentig.
  - Een seizoen zonder enige wedstrijd van de club in de database krijgt ook bij Alles geen rij: er is niets om te tekenen.
- **Later:** zie _De kaart heet Wedstrijd voor wedstrijd, staat laatst in de hoofdkolom en heeft geen tabel meer_ (23 december 2026).
  Het label "Per wedstrijd" en de uitklapper met de tabel zijn weg, en de zin staat boven de rijen.
- **Later:** de ene legenda staat weer onder de balk, boven de rijen (_Basis of bank heeft één legenda onder de balk, voor balk en rijen samen_, 26 december 2026).
