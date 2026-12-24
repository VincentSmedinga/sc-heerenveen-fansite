# De hoofdtrainers staan in de seed met de laatste dag, en een afgeleide laatste dag is de dag voor de opvolger

- **Datum:** 30 oktober 2026
- **Besluit:** de seed (`headCoaches` in `packages/db/src/staff-seed.ts`) heeft de hoofdtrainers van 1 juli 1990 tot nu uit de Nederlandse Wikipedia (gelezen op 30 oktober 2026), elk met de precisie die Wikipedia geeft.
  Waar Wikipedia een einde afleidt uit het begin van de opvolger (Jan Everse en Henk Brugge), staat als laatste dag de dag ervoor, zodat twee periodes elkaar niet overlappen.
  Een "einde van het seizoen" is de laatste dag van dat seizoen, 30 juni.
  Eén datum komt niet van Wikipedia: Robin van Persie vertrok op 23 februari 2025, volgens de aankondiging van de club (de projecteigenaar, 30 oktober 2026).
  Wikipedia heeft daar "ongeveer 23 februari", dus de rij heeft de dag met de precisie `day`, en een opmerking in de seed en de toelichting zegt waar de datum vandaan komt.
  Zijn begin is alleen als jaar bekend, en dat blijft zo.
  De toelichting (`note`) schrijft op wat de bron openlaat of tegenspreekt, in onze woorden.
  De tabel is er vanaf nu voor een nieuwe trainer: die komt als rij in de seed.
- **Waarom:** acceptatie en productie krijgen de rijen zonder iets met de hand te doen, want de site zet ze bij het opstarten in de tabel, zoals de echte bronnen.
  Een seed die een rij vindt op rol, naam en begindatum werkt hem bij en maakt geen dubbele rijen.
  Een datum corrigeren in een bestaande rij vraagt een migratie, want een andere begindatum is een andere rij.
- **Keuzes bij een gat of een tegenspraak:** Johnny Jansen begon op 10 april 2019 als interim-trainer, en andere pagina's noemen 3 juni 2019 als begin.
  We nemen de eerste datum en tonen hem niet als interim, want hij werd daarna de vaste trainer en de rest van zijn periode zou anders onjuist "(interim)" dragen.
  Tussen Jansen (ontslagen op 24 januari 2022) en Ole Tobiassen (begon op 4 februari 2022) zit een gat van tien dagen: een vraag naar een dag daarin geeft geen trainer.
  Fritz Korbach begon in februari 1990, maar zijn periode begint op 1 juli 1990, de eerste Eredivisie-wedstrijd van de club, zoals de rij zegt.
- **Alternatieven:** de seed alle rijen van de rol `coach` laten vervangen (wist later wat het beheer toevoegt).
  Jansen in twee rijen splitsen, op 3 juni 2019 (de pagina's zeggen niet wat er die dag gebeurde).
  Het gat tussen Jansen en Tobiassen dichten (we zouden een datum verzinnen).
- **Later:** de eerste termijn van Foppe de Haan eindigt sinds 22 november 2026 (#1546) op 30 juni 2004 met de precisie `day`, en niet op 1 januari 2004 met de precisie `year`; zie _De eerste termijn van Foppe de Haan eindigt op de laatste dag van 2003/04_.
- **Later:** sinds 6 december 2026 (#1973) eindigen Ron Jans en Jurgen Streppel op 30 juni, en begint Marco van Basten in juli 2012 in plaats van juni 2012; zie _Een trainer die het seizoen uitdoet, eindigt op 30 juni_.
  De rest van deze beslissing blijft staan.
