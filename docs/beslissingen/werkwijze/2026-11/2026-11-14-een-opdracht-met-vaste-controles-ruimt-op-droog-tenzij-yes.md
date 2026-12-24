# Eén opdracht met vaste controles ruimt op, droog tenzij `--yes`

- **Datum:** 14 november 2026
- **Besluit:** `pnpm clean-up` (`scripts/clean-up.js`) toont zonder vlag wat het verwijdert en wat het houdt, met de reden.
  `--yes` voert het uit en meldt elke verwijdering.
  De skill `/clean-up` draait eerst de lijst, controleert per worktree dat geen levende sessie de map als werkmap heeft, en draait dan `pnpm clean-up --yes`, met `--keep <map>` voor elke map die een sessie gebruikt.
  De beslissingen zitten in functies zonder neveneffecten, met tests zonder echte `gh`, git of database (#1259).
  `weekly-coordination` en `AGENTS.md` verwijzen naar de skill in plaats van de stappen te herhalen.
- **Waarom:** elke Coördinator ruimde op eigen manier op, en een gemiste controle verliest werk: levende Builders raakten drie keer hun map kwijt.
  Een script met vaste regels en tests is dezelfde keer overal hetzelfde.
- **Alternatieven:** de stappen alleen in `weekly-coordination` laten staan; dat blijft handwerk en wordt per sessie anders gedaan.
  Eén opdracht die altijd verwijdert; dat laat de lijst niet eerst zien.
- **Later:** dit vervangt de stappen onder _Clean up_ in `weekly-coordination` en de opruimregel bij de rol van de Coördinator in `AGENTS.md`; het besluit _De Coördinator coördineert alleen en zet werk strikt door naar een eigen sessie_ blijft gelden.
- **Later:** zie _De regels van het project blijven openbaar, de rollen komen uit de plugin `roles`_ (29 november 2026): de skill `/clean-up` en `weekly-coordination` zijn weg.
  De stappen staan nu in de skill `clean-up` van de plugin en in _Clean-up_ onder _Roles_ in `AGENTS.md`; het script en zijn controles blijven.
