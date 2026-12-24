# Een afhankelijk issue start op de branch van het eerste

- **Datum:** 20 december 2026
- **Besluit:** de Builder van een afhankelijk issue start op de branch van de eerste pull request, zodra die open is (#2250).
  - De tweede pull request heeft die branch als basis, zodat CI en de reviewer alleen het eigen werk zien.
  - Verandert de eerste branch, dan neemt de tweede Builder dat over.
  - Na het samenvoegen van de eerste gaan de eigen commits met `git rebase --onto` op `main`, zonder nieuw akkoord.
  - Toont `git range-diff`, vanaf de beoordeelde commit, geen verschil, dan geldt het verslag van de reviewer ook voor de nieuwe head-commit, als elke controle opnieuw slaagt.
    Zo niet, dan komt er een nieuwe ronde, binnen de grens van twee.
    Commits die alleen bevindingen herstellen, vallen onder de regel voor herstelcommits.
  - De staande goedkeuring dekt nooit een pull request met een andere basis dan `main`, of vóór de rebase.
    GitHub zet de basis zelf op `main` als het de branch van de eerste verwijdert, en dan is de rebase nog niet gedaan.
  - Er is hoogstens één migratie tegelijk onderweg.
  - Het profiel in `AGENTS.md` heeft de regel `Dependent issues`, zodat de plugin `roles` hetzelfde doet.
- **Waarom:** het wachten op het samenvoegen is het grootste deel van de doorlooptijd.
  Op 20 december 2026 kostte het bij #2231 78 minuten.
- **Nadeel:** herstel in de eerste pull request kan werk in de tweede geven.
- **Alternatieven:** wachten met de tweede Builder tot de eerste is samengevoegd; beide issues in één pull request (te groot voor één review).
