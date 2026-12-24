# Screenshots staan op een eigen branch, niet in de repository

- **Datum:** 25 oktober 2026
- **Besluit:** de screenshots bij een pull request staan op de branch `pr-screenshots`, één map per pull request (`pr-<nummer>/`), en worden in de beschrijving ingesloten.
  De branch is een orphan-branch met alleen een `README.md` en die mappen, en wordt nooit samengevoegd of verwijderd.
  De Builder zet de plaatjes er zelf op, zonder tweede toestemming: dat is een uitzondering op het punt Go-ahead in `AGENTS.md`.
  Een wijziging die bezoekers zien, krijgt één tot drie screenshots; een wijziging die niemand ziet, zegt dat in de beschrijving.
- **Waarom:** GitHub kan vanaf de opdrachtregel geen plaatjes aan een beschrijving hangen, en een agent moet het zelf kunnen.
  Op `main` horen ze niet: elk plaatje zou de repository voor altijd groter maken en komt in het commitbericht van de squash.
  Een eigen branch laat de geschiedenis van `main` schoon en laat de plaatjes in de beschrijvingen werken.
- **Alternatieven:** de plaatjes in `docs/` of `apps/site`; die vervuilen `main`.
  Een commentaar waar de eigenaar de plaatjes zelf in sleept; dat is niet te automatiseren.
  Bijlagen van een workflow; die verlopen en staan niet in de beschrijving.
