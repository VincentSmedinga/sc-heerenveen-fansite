# Een club heeft een volledige naam, en een kleine lijst in de importer zegt welke schrijfwijzen dezelfde club zijn

- **Datum:** 31 oktober 2026
- **Besluit:** de importer heeft een kleine, vaste lijst van clubs met hun volledige naam en hun andere schrijfwijzen, `clubFullNames` in `apps/importer/src/club-names.ts`.
  Nu is dat één club: `Excelsior Rotterdam`, met `Excelsior` en `SBV Excelsior` (#511).
  - De importer zoekt een naam eerst in die lijst.
    `Excelsior`, `SBV Excelsior` en `Excelsior Rotterdam` zijn dezelfde club, met of zonder artikel, en de club heet altijd de volledige naam.
    Een naam die er niet in staat, werkt zoals voorheen, dus `Excelsior Maassluis` blijft een andere club.
  - De pagina's tonen de volledige naam, met de slug ervan, `excelsior-rotterdam`.
    De andere schrijfwijzen staan in `club_names` en nergens op de pagina.
  - Staat een club uit de lijst twee keer in de database, dan voegt de importer ze samen bij de eerstvolgende lezing van een seizoen, in dezelfde transactie als de import (`repairClubs` in `@fansite/db/clubs`).
    De club met een artikel blijft, anders die met de meeste wedstrijden, anders de oudste.
    De wedstrijden en de andere namen gaan naar die club, de naam van de club die weggaat wordt een andere naam, en dan verdwijnt zijn rij.
    De club die blijft krijgt de volledige naam en de slug ervan.
    De oude slug, `excelsior`, vervalt zonder omleiding.
    Elke samenvoeging, naamswijziging en nieuwe naam staat in het logboek van de run.
  - Hebben twee clubs elk een eigen artikel, dan voegt de importer ze niet samen: één artikel is één club.
    Hij zegt dat in het logboek.
  - Meer clubs komen alleen op de lijst als de projecteigenaar het per club beslist.
    Bij het zoeken naar zulke paren in de lokale gegevens stond alleen Excelsior dubbel.
- **Waarom:** de pagina Tegenstanders (#415) toonde `Excelsior` en `Excelsior Rotterdam` als twee clubs, omdat Wikipedia de club in het programma met een link en in de beker zonder schrijft.
  De projecteigenaar wil één club met één adres en de volledige naam, zoals bij Sparta Rotterdam.
  De importer kan niet raden dat twee schrijfwijzen dezelfde club zijn: `Excelsior Maassluis` begint ook met `Excelsior`.
  Een lijst met namen is dan de kleinste oplossing, en de projecteigenaar kijkt per club mee.
- **Hoe:** de importer herstelt de bestaande gegevens zelf bij de volgende lezing en niet met een migratie.
  De lokale gegevens zijn echte importen, en op acceptatie en productie draait de import elk uur: een migratie zou dezelfde stappen maken zonder dat ze in het logboek van de run komen.
  Een tweede lezing verandert niets meer.
- **Nadeel:** een club moet op de lijst staan voordat hij goed samengaat.
  Een nieuw paar dat niet op de lijst staat, wordt nog steeds twee clubs tot iemand het ziet.
  De lijst is een tweede plek met clubnamen naast `otherClubGroups` in `relevance-terms.ts`; die twee hebben een ander doel en blijven los.
- **Alternatieven:** de volledige naam raden uit het begin van een naam (`Excelsior` en `Excelsior Maassluis` zouden samenvallen); een migratie die de twee clubs samenvoegt (geen regel in het logboek, en de lijst moet in de importer toch bestaan); een samenvoegcommando (een commando voor één club, en de lijst doet het vanzelf); de oude slug laten omleiden (er zijn nog geen openbare links, zie #33).
- **Later:** zie _Het herstel van de clubs draait aan het begin van elke run, en een datum van meer dagen is een datum in elke schrijfwijze_ (1 november 2026): het herstel draait aan het begin van de run, vóór een seizoen wordt gelezen, en in een eigen transactie in plaats van in de transactie van de import.
  De rest blijft: de lijst, de volledige naam en de slug, wie blijft en wat er in het logboek komt.
- **Later:** zie _Een doorverwijzing op Wikipedia is hetzelfde artikel, dus dezelfde club_ (3 november 2026): "Hebben twee clubs elk een eigen artikel, dan voegt de importer ze niet samen" geldt alleen voor artikelen die geen doorverwijzing zijn.
  `SBV Excelsior` is een doorverwijzing naar `Excelsior Rotterdam`, dus voor Excelsior Rotterdam komt de waarschuwing niet meer voor; ze blijft voor een lijstclub met twee echte artikelen.
  "Meer clubs komen alleen op de lijst als de projecteigenaar het per club beslist" blijft voor namen, maar een titel die een doorverwijzing is, hoeft er niet op: de importer vraagt dat aan Wikipedia.
  `clubFullNames` blijft zoals hij is.
- **Later:** zie _De schrijfwijzen van de oude eindstanden staan in de lijst van de importer_ (6 december 2026): "Nu is dat één club" klopt niet meer.
  De lijst heeft sindsdien ook negen clubs met de schrijfwijzen van de oude eindstanden, met hun huidige naam als volledige naam.
  De rest blijft: de projecteigenaar beslist per club, en de importer herstelt de gegevens bij de volgende run.
