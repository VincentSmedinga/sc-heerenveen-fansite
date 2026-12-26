# Een schakelaar schrijft op papier zijn naam en keuze met CSS

- **Datum:** 14 december 2026
- **Besluit:** `SegmentedControl` en `SegmentedLinks` tonen op papier de naam uit `aria-label`, een middenpunt en de gekozen optie.
  Een groep zonder keuze is er niet.
- **Waarom:** de naam staat al in het HTML, dus er hoeft geen tekst bij.
  Een dubbele punt zou twee keer achter elkaar staan bij "Laatste overwinning: waar we wonnen".
- **Alternatieven:** alleen de keuze tonen (dan is "Alles" niet te begrijpen); een extra element in de groep (dan meet de schakelaar zijn opties verkeerd).
- **Later:** de gekozen optie heeft op papier geen overgang (14 december 2026, #2127).
  Uit Safari was ze bijna wit, de tekstkleur van het donkere scherm, terwijl de naam ervoor wel donker was.
  Alleen zij had een overgang van kleur, en we nemen aan dat Safari het begin daarvan afdrukt.
  De regel staat bij de schakelaar en niet voor alle elementen: op de pagina's die we nakeken houdt verder niets op papier een overgang van kleur.
- **Later:** de reden voor het weghalen van de overgang is niet bewezen (16 december 2026, #2167).
  Het bijna wit bleek te komen van het hulpmiddel dat het thema pas na het laden koos.
  Koos het dat vóór het laden, dan drukte de motor van Safari de optie donker af.
  De regel `transition: none` blijft, want ze kan geen kwaad.
- **Later:** sinds 25 december 2026 heet de kaart "Laatste zege", met het anker `laatste-zege` (#2590).
