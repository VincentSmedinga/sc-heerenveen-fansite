# Bij een verschil blijft de invoer staan en schrijft de import het op

- **Datum:** 1 november 2026
- **Besluit:** de import (`apps/importer/src/edited-matches.ts`) beoordeelt elk onderdeel met een markering apart (#272):
  1. Heeft Wikipedia voor het onderdeel nog niets, dan blijft de invoer staan en wordt niets gemeld.
     "Niets" is: bij de aftrap geen tijd, bij de uitslag de status gepland, bij de doelpunten geen doelpunten.
  2. Heeft Wikipedia hetzelfde, dan verdwijnt de markering en schrijft de import `match.caught-up` in het logboek.
     Hetzelfde is bij de doelpunten: dezelfde kant, minuut, blessuretijd, soort en speler, in elke volgorde.
     De speler van ons is dezelfde als hij hetzelfde `player_id` heeft, en een andere speler als de naam in hoofdletters en kleine letters overeenkomt.
     Het onderdeel volgt vanaf dan Wikipedia.
  3. Zegt Wikipedia iets anders, dan blijft de invoer staan, en schrijft de import `match.differs` in het logboek en een waarschuwing in `match_imports.last_warning`, met beide waarden.
     Dat gebeurt één keer: `match_edits.reported_kickoff`, `reported_result` en `reported_goals` bewaren wat Wikipedia de vorige keer zei.
     Zegt Wikipedia hetzelfde als de vorige keer, dan zwijgt de import.
     Maakt Wikipedia er iets nieuws van, of neemt een redacteur het onderdeel opnieuw in, dan is het weer nieuws.
- **Waarom:** de redactie weet vaak meer dan een anonieme bewerking op Wikipedia, maar kan zich ook vergissen, dus het verschil hoort bij een mens (#577).
  Tot dan is de invoer laten staan veiliger dan Wikipedia laten winnen, en één regel per verschil houdt het logboek leesbaar bij een import die elk uur draait.
  De uitslag en de doelpunten tellen apart, want Wikipedia loopt met de ene achter de andere aan.
- **Nadeel:** tot #577 klaar is, staat de invoer tot een beheerder haar weghaalt, en ziet een redacteur het verschil alleen op de pagina van de wedstrijd ("Wikipedia zegt iets anders") en in `pnpm run import:status`.
  De stand na 90 minuten telt mee in "hetzelfde": heeft Wikipedia hem niet en de redactie wel, dan is dat een verschil.
- **Alternatieven:** Wikipedia wint zodra het iets heeft (een vandaal op Wikipedia overschrijft de redactie); het verschil meteen als wachtende wijziging vastleggen (dat is #577, om #272 in één pull request te houden); het verschil bij elke run opnieuw schrijven (honderden regels voor één afwijking).
- **Later:** zie _Een afwijking van Wikipedia komt bij een redacteur, die beslist_ en _Een afwijking is een wachtende wijziging per onderdeel, en één functie beslist ze_: het verschil wordt ook een wachtende wijziging, de beheerders krijgen een mail en een redacteur beslist, of de import neemt Wikipedia over na zeven dagen.
  Wat blijft: de invoer blijft staan, het verschil staat één keer in het logboek en in de waarschuwing, en `match_edits.reported_*` houdt dat bij.
- **Later:** zie _De doelpunten van een wedstrijd met een verslag zijn van het verslag_ (11 november 2026): punt 2 geldt niet voor de doelpunten van een wedstrijd met een verslag.
  Heeft Wikipedia daar hetzelfde, dan blijft de markering staan en schrijft de import geen `match.caught-up`.
- **Later:** zie _Een naam die Wikipedia alleen korter of voller schrijft, is geen afwijking_: bij doelpuntenmakers en de scheidsrechter is een naam die alleen korter of voller is geen "iets anders".
