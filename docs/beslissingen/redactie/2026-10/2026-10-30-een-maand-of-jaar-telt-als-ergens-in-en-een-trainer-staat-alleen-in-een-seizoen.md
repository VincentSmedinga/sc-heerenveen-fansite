# Een maand of jaar telt als "ergens in", en een trainer staat alleen in een seizoen als hij er zeker een dag in dienst was

- **Datum:** 30 oktober 2026
- **Besluit:** een datum met de precisie `month` of `year` staat als de eerste dag van die maand of dat jaar, en betekent dat de echte dag ergens daarin ligt.
  De einddatum is de laatste dag van de periode.
  Een einde in een maand of jaar telt als "in die maand gestopt", dus de laatste dag die zeker is, is de dag ervoor.
  Daarop rekenen twee vragen in `packages/db/src/staff.ts` en `queries.ts`:
  - `findStaffOn` zegt `certain` met de persoon als de dag zeker in zijn periode ligt, `uncertain` met de mogelijke personen als de dag in de onzekerheid van een grens ligt, en `none` voor een dag in een gat of vóór de eerste rij.
    Op de dag dat een nieuwe trainer begint, is hij de trainer.
  - `listStaffInSeason` geeft de staf die zeker een dag van het seizoen in dienst was, op volgorde van begin en niet op aantal wedstrijden.
    Een trainer die "in 2024" begon, staat niet in 2023/24, en Van Basten, die volgens Wikipedia in juli 2014 stopte, niet in 2014/15.
- **Waarom:** de pagina mag geen naam bij een seizoen of wedstrijd zetten die we niet weten.
  Een seizoen met een trainer te veel is een fout die een bezoeker meteen ziet, een dag die `uncertain` heet doet niemand pijn.
  De volgorde op begin is wat de seizoenspagina toont ("op volgorde van begin"), en een telling per trainer hoort bij de pagina van een wedstrijd (#108), die de dagen toch al per wedstrijd vraagt.
- **Gevolg:** een seizoen waarin een datum vaag is, kan een trainer missen die er volgens Wikipedia maar een deel van was.
  Henk Brugge begon "in februari of maart 2025": we nemen februari, en hij staat in 2024/25.
  De trainers uit de jaren negentig en tot 2014 hebben vaak alleen een maand of jaar, dus bij hen zegt de vraag naar een dag vaker `uncertain`.
- **Alternatieven:** de eerste dag van een maand of jaar als de echte dag nemen (een gok, en een wedstrijd komt bij de verkeerde trainer).
  Een trainer in elk seizoen tonen dat zijn periode ook maar mogelijk raakt (twee trainers te veel bij Lodeweges en Van Persie).
  De trainer van een seizoen kiezen met de meeste wedstrijden (kan niet zonder de dag per wedstrijd en de onzekerheid ervan).
