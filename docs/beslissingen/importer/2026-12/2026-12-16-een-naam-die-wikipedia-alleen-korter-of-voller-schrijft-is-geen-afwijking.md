# Een naam die Wikipedia alleen korter of voller schrijft, is geen afwijking

- **Datum:** 16 december 2026
- **Besluit:** een naam die alleen korter of voller is, met of zonder voorletter, is geen afwijking van de invoer van de redactie (#2158).
  Dat geldt voor doelpuntenmakers en de scheidsrechter: er is geen mail, geen wachtende wijziging, geen regel in het logboek en geen waarschuwing.
  De invoer en de markering blijven staan.
  - **Hetzelfde:** hoofdletters en accenten tellen niet.
    Twee namen zijn hetzelfde als ze gelijk zijn, of als de kortste in hele woorden het einde is van de langste.
    Voor de achternaam past een voorletter met een punt bij een voornaam die met die letter begint.
    Een tussenvoegsel als "de" of "van" is geen voornaam.
    Heeft iemand twee voornamen, dan past de voorletter bij elk van beide: "K. de Vries" en "J. de Vries" zijn "Kees Jan de Vries".
  - **Doelpunten:** kant, minuut, blessuretijd en soort moeten gelijk zijn, en elk doelpunt hoort bij precies één doelpunt van de andere lijst.
    Hebben beide een speler van sc Heerenveen, dan telt alleen de speler.
  - **Niet overnemen:** past een naam alleen volgens deze regels, dan is dat voor de import "Wikipedia heeft nog niets" en niet "hetzelfde".
    Bij "hetzelfde" zou de markering verdwijnen en de naam van Wikipedia de volle naam van de redactie vervangen.
    Een wijziging die alleen op deze manier om namen ging, vervalt daarmee ook (`reverted`).
  - **Waar:** `isSameName` in `apps/importer/src/edited-matches.ts`.
- **Waarom:** er valt niets te beslissen.
  In de kopie van acceptatie van 15 december 2026 hadden 981 van de 1.162 doelpunten van tegenstanders van Wikipedia een naam van één woord.
  Twee spelers met dezelfde achternaam vragen geen extra regel: een achternaam zegt niet wie van de twee Wikipedia bedoelt, en de import vergelijkt alleen bij dezelfde kant, minuut en soort.
- **Nadeel:** schrijft Wikipedia een vollere naam dan de redactie, dan hoor je dat ook niet.
  Twee broers met dezelfde voorletter zijn bij "K." niet te onderscheiden.
- **Alternatieven:** alleen de mail stoppen (dan staat er een afwijking in het beheer waar niets te kiezen valt); alleen hele achternamen, zonder voorletters (dan blijft een deel van de mails komen); de namen opzoeken in de opstelling van de tegenstander of koppelen aan een persoon (werkt alleen met een verslag of een gevonden persoon, en voegt bij dezelfde minuut en kant niets toe); openstaande afwijkingen laten staan tot een redacteur beslist (extra code voor iets zonder keuze).
