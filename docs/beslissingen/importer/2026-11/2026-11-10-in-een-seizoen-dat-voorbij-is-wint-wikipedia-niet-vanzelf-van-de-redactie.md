# In een seizoen dat voorbij is wint Wikipedia niet vanzelf van de redactie

- **Datum:** 10 november 2026
- **Besluit:** de regel dat de import na zeven dagen Wikipedia overneemt, geldt alleen voor het lopende seizoen (#1025).
  In een seizoen dat voorbij is blijft de invoer van de redactie staan tot een persoon beslist, in het beheer of met `pnpm run import:changes`.
  Wijzigingen die al wachten blijven wachten.
  De projecteigenaar besloot dat op 10 november 2026; de punten hieronder zijn de keuzes bij het bouwen.
  - **Welke wijzigingen:** elke wijziging die wacht in `match_changes`, dus een afwijking van de invoer van de redactie en ook een verdachte wijziging van een wedstrijd van Wikipedia.
    Beide vallen onder dezelfde zeven dagen (`hasStood` in `apps/importer/src/match-changes.ts`), en het issue vraagt het voor "een wachtende wijziging".
  - **Eén plek:** `takenOverAt` in `packages/db/src/match-conflicts.ts` geeft het moment waarop de import een wijziging overneemt, of niets als hij dat nooit doet.
    De import, de mail over een afwijking, het beheer, `import:status` en `import:changes` vragen het daar, dus ze zeggen hetzelfde.
  - **De grens:** een seizoen is voorbij vanaf 1 juli van het volgende, in UTC, zoals `seasonOf`.
    Het seizoen van een wijziging staat in `match_changes.season`.
    Eindigen de zeven dagen na 30 juni, dan neemt de import de wijziging ook niet over, en de teksten beloven dan geen dag.
    De teksten zeggen daarom "voorbij of bijna voorbij": in de laatste week van juni loopt het seizoen nog.
  - **Wat blijft:** een wijziging vervalt nog steeds als Wikipedia hetzelfde zegt als de invoer of de oude waarde terugzet.
    Geen wijziging wordt aangenomen, afgewezen of gesloten omdat de regel verandert, en er is geen migratie.
  - **Een pagina die als geheel wacht:** wachten er in een seizoen dat voorbij is meer dan zes wijzigingen, dan blijft de pagina vastgehouden tot iemand ze beslist.
    De zeven dagen maakten haar daar eerder vanzelf weer vrij.
  - **De teksten:** het beheer, de mail en de twee opdrachten zeggen bij een seizoen dat voorbij is dat de wijziging wacht tot iemand beslist.
    Het scherm van een vastgehouden wijziging zei dat al, ook in juli en augustus; nu klopt dat weer.
  - **De lezing van elke week:** de pauze van een week en vijf minuten blijft (`rereadEveryMs`).
    De vijf minuten waren er voor de zeven dagen en beslissen nu niets meer; ze weghalen hoort niet bij dit issue.
- **Waarom:** aan een oud seizoen werkt op Wikipedia bijna niemand meer, dus een verschil is daar eerder een fout van Wikipedia dan nieuws.
- **Alternatieven:** de regel houden zoals hij is (een goede verbetering verdwijnt na een week).
  Alle wachtende wijzigingen van afgelopen seizoenen eenmalig afwijzen (verliest werk dat nog bekeken moet worden).
  De regel alleen veranderen voor de invoer van de redactie en een verdachte wijziging van Wikipedia zelf wel overnemen (twee regels voor dezelfde zeven dagen, en het scherm van zo'n wijziging zegt al dat er niets verandert).
- **Nadeel:** een echte verbetering die Wikipedia na 30 juni doet en die iets overschrijft, komt alleen nog op de site als iemand haar aanneemt.
