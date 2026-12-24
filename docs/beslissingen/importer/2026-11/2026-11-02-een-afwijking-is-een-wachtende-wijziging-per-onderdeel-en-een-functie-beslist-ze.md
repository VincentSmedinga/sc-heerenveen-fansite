# Een afwijking is een wachtende wijziging per onderdeel, en één functie beslist ze

- **Datum:** 2 november 2026
- **Besluit:** een verschil tussen Wikipedia en een onderdeel van een aangepaste wedstrijd is een rij in `match_changes` (#577):
  - **Per onderdeel:** de nieuwe kolom `part` (`kickoff`, `result` of `goals`) zegt welk onderdeel het is, en is leeg bij een gewone wijziging.
    De klasse is `suspicious`, de reden "wijkt af van de invoer van de redactie", `old_value` is de invoer en `new_value` wat Wikipedia zegt.
    `proposal` is dat onderdeel zoals Wikipedia het heeft, als JSON, zodat het besluit niets van Wikipedia hoeft te vragen.
    De beoordeling van gewone wijzigingen (`readSeasonChanges`) negeert rijen met een `part`: een afwijking heeft haar eigen beoordeling in `edited-matches.ts`.
  - **Eén keer:** de import legt een afwijking vast zodra `match_edits.reported_*` zegt dat het nieuws is.
    Staat de afwijking al in `reported_*` maar nog niet in `match_changes` (gemeld vóór dit besluit), dan legt de import haar vast zonder haar nog eens in het logboek te zetten.
    Zegt Wikipedia hetzelfde als een wijziging die wacht, dan telt de run mee (`times_seen`) en ververst `proposal`.
  - **Eén functie:** `decideConflict` in `packages/db/src/match-conflicts.ts` beslist een afwijking, in de transactie van de aanroeper en met haar regel in het logboek.
    "Neem Wikipedia over" schrijft dat onderdeel, wist de markering (en de rij in `match_edits` als er geen over is) en schrijft `match.take-over`.
    "Houd onze invoer" laat alles staan en schrijft `match.keep`.
    Het beheer, het commando `pnpm run import:changes` en de zeven dagen van de import roepen haar aan, dus een besluit heeft overal dezelfde uitkomst.
  - **Zonder account:** het commando en de import hebben geen account, dus hun regel in het logboek heeft een lege `user_id` ("de import"), met de reden "Besloten met het commando import:changes" of "Niemand besliste in zeven dagen, dus de import nam Wikipedia over".
    Het commando `accept` neemt Wikipedia over, `reject` houdt de invoer.
  - **Zeven dagen:** de regel van #460 blijft, en staat nu op één plek (`conflictStandsMs`).
    Staat de waarde na zeven dagen nog op Wikipedia en heeft niemand beslist, dan neemt `importEditedMatch` het onderdeel over (`resolution` is `stood`).
    Zet Wikipedia de waarde van de redactie terug, dan wordt de wijziging afgewezen (`reverted`) en schrijft de import `match.caught-up` met "De afwijking is vervallen".
    Maakt Wikipedia er iets anders van, dan is de oude afwijking `replaced` en begint een nieuwe.
  - **Een invoer vervangt:** slaat een redacteur een onderdeel opnieuw op, dan vervalt de afwijking van dat onderdeel (`replaced`), en haalt hij de hele invoer weg, dan vervallen ze allemaal.
- **Waarom:** de import en het beheer moeten hetzelfde besluit nemen, en de rij in `match_changes` is de plek waar het commando al op leest.
  Een kolom `part` houdt de afwijking per onderdeel, zoals #272 het beoordeelt, en laat de gewone wijzigingen ongemoeid.
- **Alternatieven:** de afwijking alleen in `match_edits.reported_*` laten staan en het besluit daarop bouwen (het commando en het zeven-dagenrecht hebben dan een eigen tijdlijn, en `match_changes` toont niet wat wacht); een eigen tabel voor afwijkingen (twee plekken die een redacteur moet lezen); het besluit in de site en een eigen versie in het commando (twee uitkomsten voor hetzelfde besluit).
