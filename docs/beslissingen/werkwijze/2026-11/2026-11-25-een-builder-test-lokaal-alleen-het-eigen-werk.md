# Een Builder test lokaal alleen het eigen werk

- **Datum:** 25 november 2026
- **Besluit:** een Builder draait lokaal `pnpm lint`, `pnpm typecheck` en de tests die de gewijzigde code toetsen.
  Een zware controle draait alleen, of voor een deel, als die het werk zelf toetst of de screenshots levert.
  De rest is aan CI.
- **Waarom:** de hele keten kostte bij #1646 16 van de 28 minuten, en CI draait dezelfde controles toch.
  Lint en typecheck zijn goedkoop en voorkomen de meeste extra pushes.
- **Nadeel:** een fout elders komt pas in CI boven, en kost dan een extra push.
- **Alternatieven:** alle tests van de geraakte pakketten; dan draait een wijziging in de database of de site nog steeds minuten.
  Ook de pakketten die ervan afhangen; dan draait een wijziging in `db` of `shared` bijna alles.
  Een tabel met zware controles per soort wijziging; dat is trager en een lijst om bij te houden.
  Ook lint en typecheck aan CI laten; dat bespaart weinig en geeft meer rode runs.
- **Later:** zie _Een Builder draait lokaal niet wat de commit-hook en CI al doen_ (20 december 2026): `pnpm lint` is geen lokale stap meer, en voor de site draait de Builder `test:rules` en `vitest run --changed`.
