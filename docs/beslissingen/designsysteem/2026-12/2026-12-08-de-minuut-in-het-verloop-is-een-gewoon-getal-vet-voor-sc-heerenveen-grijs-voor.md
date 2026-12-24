# De minuut in het verloop is een gewoon getal: vet voor sc Heerenveen, grijs voor de tegenstander

- **Datum:** 8 december 2026
- **Besluit:** in `MatchTimeline` staat de minuut als gewoon getal, zonder pil (#2021).
  Die van sc Heerenveen is vet (`--hf-figure-font-weight`) in de kleur van een kop (`--hf-colour-text-heading`), en die van de tegenstander heeft het gewicht van gewone tekst in grijs (`--hf-colour-text-secondary`).
  De minuut staat rechts uitgelijnd in een eigen kolom met een kleinste breedte van 3,25 rem, in tabelcijfers en in de maat van metatekst, op de basislijn van de eerste regel van de gebeurtenis.
  Geen rand, geen vulling en geen regel voor geforceerde kleuren: het verschil in gewicht blijft daar vanzelf.
  Alleen Verloop krijgt dit uiterlijk.
- **Waarom:** de pil maakte elke regel druk naast het pictogram en de stand.
  Het gewicht zegt zonder kleur en zonder rand wiens gebeurtenis het is, zoals in de regel met doelpuntenmakers van `Match`.
  De kolom past op `120+10’`, langer dan de langste minuut in de gegevens (`120+4’`), en wordt breder bij een langere minuut in plaats van af te breken.
  De kleur van een kop haalt op de kaart 15,8:1 in licht en 14,5:1 in donker, het grijs 6,4:1 en 10,7:1.
- **Alternatieven:** de pil houden; een zacht label, een klein lichtblauw vlak met vette tekst voor sc Heerenveen en niets voor de tegenstander; hetzelfde getal voor beide met een smalle balk in de kleur van een knop voor sc Heerenveen; ook de regel met doelpuntenmakers zijn kleuren laten verliezen.
