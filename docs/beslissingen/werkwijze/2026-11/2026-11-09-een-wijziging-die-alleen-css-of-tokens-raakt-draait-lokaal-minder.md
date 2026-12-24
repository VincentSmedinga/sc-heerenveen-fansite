# Een wijziging die alleen CSS of tokens raakt, draait lokaal minder

- **Datum:** 9 november 2026
- **Besluit:** raakt een wijziging alleen CSS of designtokens, dus geen TypeScript, markup, paginatekst of logregel, dan draait de Builder lokaal `pnpm lint`, `pnpm typecheck`, `pnpm test` en `pnpm --filter design-system build-storybook`.
  `pnpm build`, `pnpm test:a11y` en `pnpm test:stories` laat hij aan CI.
  Elke andere wijziging houdt de hele keten.
  Voor de Reviewer verandert niets: die neemt de zware controles al uit CI over.
- **Waarom:** CI draait dezelfde zware controles toch, in parallelle jobs.
  Lokaal wachten ze op één slot dat alle worktrees delen: twee Builders op tokenwijzigingen (#957 en #958) wachtten elk 15 tot 25 minuten.
  De Storybook-build blijft lokaal, want de screenshots komen eruit.
- **Nadeel:** een fout die alleen de zware controles zien, komt later boven, via Auto-fix of de Coördinator, en kost dan een extra push.
- **Alternatieven:** de hele keten lokaal houden; dat is trager en geeft dezelfde uitkomst.
  Alle controles aan CI laten; dan mist de Builder de snelle fouten en de screenshots.
- **Later:** dit beperkt _De zware controles delen de machine_ voor deze soort wijziging; de rest van die beslissing geldt nog.
- **Later:** sinds 25 november 2026 vervangt _Een Builder test lokaal alleen het eigen werk_ deze beslissing: die regel geldt voor elke wijziging.
