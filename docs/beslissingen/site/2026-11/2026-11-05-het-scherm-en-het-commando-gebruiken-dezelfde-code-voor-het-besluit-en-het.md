# Het scherm en het commando gebruiken dezelfde code voor het besluit, en het scherm toont wat de import bewaarde

- **Datum:** 5 november 2026
- **Besluit:** de code die een voorstel toepast verhuist van de importer naar `packages/db/src/match-changes.ts`, zoals `decideConflict` in `match-conflicts.ts`: `decideChange`, met `updateMatch`, `storeGoals`, het voorstel en de typen `ReadMatch` en `ReadGoal`.
  De importer haalt ze uit dat pakket.
  Het scherm laat zien wat de site heeft en wat Wikipedia nu zegt, in woorden en per onderdeel dat verschilt, uit het voorstel dat de import bewaarde.
  Het toont ook sinds wanneer en hoe vaak de import het zag, waarom de wijziging wacht (de Engelse reden van de import in het Nederlands), wat er zonder besluit gebeurt en een link naar de pagina van het seizoen op Wikipedia.
  Een besluit over een wedstrijd die er niet meer is, verandert niets en zegt dat.
- **Waarom:** twee wegen naar hetzelfde besluit moeten hetzelfde doen, en een beheerder die niet ziet sinds wanneer en waarom iets wacht, kan niet beslissen.
  De regel van de import in één regel tekst (`old_value` en `new_value`) is Engels en voor een machine; het voorstel heeft de velden.
- **Alternatieven:** de code in de importer laten en in de site kopiëren (verworpen: ze lopen uit elkaar).
  Alleen de oude en de nieuwe waarde tonen (verworpen: de beheerder moet raden hoe oud het is en waar hij het controleert).
  De regel `old_value` en `new_value` tonen (verworpen: Engels, en een lange regel op een telefoon).
