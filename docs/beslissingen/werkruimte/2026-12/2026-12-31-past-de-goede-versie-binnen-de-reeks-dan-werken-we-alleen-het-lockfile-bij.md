# Past de goede versie binnen de reeks, dan werken we alleen het lockfile bij

- **Datum:** 31 december 2026
- **Besluit:** we lossen Dependabot-melding 9 over `js-yaml` op in `pnpm-lock.yaml`, zonder override.
  De opdracht is `pnpm update js-yaml -r --depth Infinity`.
- **Waarom:** `cosmiconfig` 9 vraagt `^4.1.0`, dus de goede versie 4.3.3 past.
  Een override is er voor een reeks die de goede versie tegenhoudt.
- **Alternatieven:** een override `cosmiconfig@9>js-yaml` op 4.3.3.
  Die moet iemand later weer weghalen.
  Of alles naar versie 5 brengen: dat is een major-update buiten de reeks van `cosmiconfig` 9.
  Of de melding wegklikken: dan blijft de kwetsbare versie in het lockfile staan.
