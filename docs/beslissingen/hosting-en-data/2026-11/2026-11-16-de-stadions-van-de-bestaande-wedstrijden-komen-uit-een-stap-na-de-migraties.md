# De stadions van de bestaande wedstrijden komen uit een stap na de migraties

- **Datum:** 16 november 2026
- **Besluit:** een stap na de migraties (`migrateStadiums`, in `prepareDatabase` en in `pnpm db:migrate`) maakt de stadions één keer (`seedStadiums`) en koppelt daarna de wedstrijden met een stadiontekst en zonder stadion (`linkMatchesToStadiums`).
  De eerste doet niets zodra er een stadion is, de tweede kijkt alleen naar wedstrijden zonder koppeling, dus de stap is te herhalen.
  Een wedstrijd waarvan geen stadion zeker is, houdt zijn tekst en blijft zonder `stadium_id`.
  De import koppelt een nieuwe wedstrijd, en elke schrijfactie die de tekst, de dag of de thuisclub van een wedstrijd kan veranderen, koppelt hem opnieuw (`linkMatchToStadium`): de import van Wikipedia, een wijziging of verschil dat de redactie overneemt, het formulier van het beheer en het ongedaan maken ervan.
- **Waarom:** de koppeling heeft de logica van `findStadium` nodig, en dezelfde code doet het voor een nieuwe wedstrijd, zodat de migratie en de import niet uit elkaar lopen.
  Een stap in TypeScript is te testen met een database en te herhalen, wat een SQL-migratie met een lijst namen niet is.
- **Alternatieven:** de stadions en de koppeling in de SQL van de migratie (de logica van de koppeling zou er twee keer staan); een eigen opdracht die de eigenaar draait (dan staan de stadions niet klaar bij de volgende start).
- **Wat erin zit:** een stadion voor elke naam in de wedstrijden, behalve dat de schrijfwijzen van één naam en de namen van één veld bij elkaar horen.
  Die lijst staat in `renamedStadiums` in `stadiums.ts`, in de volgorde van de namen; de eerste naam heeft geen start en elke volgende begint met het seizoen van de eerste wedstrijd met die naam in onze gegevens.
  De toelichting zegt dat dit niet het echte begin is; de redactie kan het verbeteren.
  Een club heeft een veld als thuisveld als hij de meeste uitwedstrijden daar speelde; een veld waar geen club de meeste had, zoals een neutraal terrein, heeft geen thuisclub.
  De velden van een club komen in de volgorde van zijn eerste wedstrijd daar.
