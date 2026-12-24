# Een vastgehouden wijziging van Wikipedia beslist een beheerder in het beheer, in de schermen van de wedstrijden

- **Datum:** 5 november 2026
- **Besluit:** alleen een beheerder neemt een vastgehouden wijziging over of wijst haar af, met een reden die in het logboek komt (#752).
  De wijzigingen staan in de lijst per seizoen onder "Wikipedia wacht (n)", als kaart op de pagina van de wedstrijd en als regel op de kaart "Te doen".
  Het logboek gebruikt `match.take-over` en `match.keep`, de soorten van een afwijking met de invoer van de redactie: de enum van `audit_log.action` verandert niet, en het `detail` zegt dat het een wijziging van Wikipedia is.
- **Waarom:** de schermen van de wedstrijden en het besluit over een afwijking met de invoer van de redactie zijn al voor de beheerder, en een vastgehouden wijziging is verdacht, dus beslist wie al over de gegevens van Wikipedia beslist.
  Eén plek per soort voorkomt dat de eigenaar op de host moet zijn voor wat een scherm kan.
- **Alternatieven:** ook redacteuren laten beslissen (verworpen: zij komen niet op de schermen van de wedstrijden en het zou de groep vergroten die wedstrijdgegevens raakt).
  Eén nieuwe pagina met alle wijzigingen van alle seizoenen (verworpen: een nieuw scherm naast drie die het al kunnen, en de wedstrijd zelf staat er niet bij).
  Nieuwe soorten in het logboek (verworpen: het vraagt een migratie van de enum, en de twee soorten zeggen al wat er gebeurt).
- **Later:** zie _De reden bij een opslag of een besluit in het beheer is optioneel_ (12 november 2026): de reden bij het besluit mag leeg.
- **Later:** zie _Een wedstrijd waarop Wikipedia wacht of afwijkt, staat in Te doen, ook als hij nog niet gespeeld is_ (7 december 2026): de keuze "Wikipedia wacht (n)" in de lijst is weg, de wedstrijd staat nu in de groep Te doen met de tag "Wikipedia wacht" (#1991).
  Wie beslist, en de kaart op de pagina van de wedstrijd, blijven zoals ze zijn.
