# Vijf spelers krijgen de linie waarin ze de meeste wedstrijden begonnen, met de hand in `personLines`

- **Datum:** 4 december 2026
- **Besluit:** de linie van een speler volgt de linie waarin hij de meeste wedstrijden begon, met de hand vastgelegd in `personLines` in `apps/importer/src/person-lines.ts` (#1941).
  Meerderheid betekent meer dan de helft van de basisplaatsen in wedstrijden met een formatie, over zijn hele tijd bij de club, met minstens vijf basisplaatsen.
  Invallen telt niet mee.
  Dat gaf vijf spelers een andere linie dan die van Wikidata: Joop Gall en Harry Decheiver worden middenvelder, Stanley MacDonald en Erik ten Voorde verdediger, en René van der Gijp aanvaller.
  Een linie die de redactie met de hand vastlegt, blijft staan: de bron `manual`, uit het beheer of uit `personLines`, vervangt geen enkele import.
- **Waarom:** de opstellingen van de wedstrijden met een formatie lieten het zien.
  Alleen de opstellingen van 1990/91 en 1991/92 en die van de redactie zeggen per wedstrijd iets nieuws over de linie.
  In de seizoenen uit het archief van de Fansite komt de linie per wedstrijd uit de ene linie van de speler zelf.
  De bewaarde linie is één linie voor een hele loopbaan, dus de telling gaat ook over de hele loopbaan.
  Onder vijf basisplaatsen zegt een linie te weinig, en een wissel zegt niets over de linie.
  Een vaste lijst is klein, gaat met de deploy mee naar elke omgeving en wordt door geen import overschreven.
- **Alternatieven:** een regel in de importer die de meerderheid uit alle opstellingen berekent en boven Wikidata zet.
  Die zet in feite het archief van de Fansite boven Wikidata, tegen _De bronnen van de linie en het land hebben een vaste volgorde_, en maakt van een vleugelspits in een 4-2-3-1 een middenvelder.
  De redactie zet de linie met de hand in het beheer: twee keer werk, op acceptatie en op productie, en niets in de repository.
  Alleen de twee seizoenen 1990/91 en 1991/92 tellen: dan verandert ook een middenvelder die in 1991/92 vooral aanvaller was, maar in latere seizoenen middenvelder.
- **Later:** zie _De linie van een speler is een uitzondering op acceptatie als leidende omgeving_ in `site/` (5 december 2026).
  Het besluit blijft, maar "twee keer werk" was de verkeerde reden om het beheer af te wijzen: productie start eenmalig met de database van acceptatie.
  De goede reden is dat geen import de lijst overschrijft en dat de geschiedenis in de repository staat.
- **Later:** zie _Achttien spelers krijgen met de hand de linie die uit alle bronnen samen volgt_.
  Voor die spelers telt niet alleen de meerderheid van de basisplaatsen; de vijf van #1941 houden hun linie.
