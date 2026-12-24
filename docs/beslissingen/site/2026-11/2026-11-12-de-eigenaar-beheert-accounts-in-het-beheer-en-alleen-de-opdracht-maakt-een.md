# De eigenaar beheert accounts in het beheer, en alleen de opdracht maakt een eigenaar

- **Datum:** 12 november 2026
- **Besluit:** de eigenaar voegt accounts toe, wijzigt voornaam, adres en rol en zet ze aan of uit, op `/beheer/accounts`.
  De rol eigenaar geeft alleen `admin create <adres> owner` op de host; bij een account dat er al is, zet de opdracht de rol, en een nieuw account heeft een voornaam nodig.
  Het formulier van de eigenaar heeft geen rol en geen status, en een verzoek dat ze toch stuurt, krijgt een fout zonder veld.
  Een account wordt nooit verwijderd.
  Elke wijziging schrijft `account.create`, `account.edit`, `account.disable` of `account.enable` in `audit_log`, met het nummer van het account en in `detail` wat er veranderde, nooit een adres.
  Aan en uit zijn twee eigen acties, omdat ze in het logboek het belangrijkst zijn.
- **Waarom:** de opdracht op de host was er voor een handvol mensen; met een redactie wil de eigenaar het zelf kunnen.
  Een migratie met het adres van de eigenaar zou persoonsgegevens in een openbare repository zetten.
  Het logboek verwijst naar accounts, dus verwijderen breekt het.
- **Alternatieven:** ook redacteuren laten beheren; de eigenaar met een migratie maken; accounts verwijderen; één actie `account.edit` voor alles.
