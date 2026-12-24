# De kaart Opvallende uitslagen is er alleen voor een seizoen waarin elke club bij zijn wedstrijden hoort

- **Datum:** 6 december 2026
- **Besluit:** de kaart verschijnt alleen als elke andere club van de stand precies één thuis- en één uitwedstrijd van ons in die competitie heeft, en elke wedstrijd bij precies één club van de stand hoort (#1963).
  Een afgelaste of nog te spelen wedstrijd telt mee.
  Anders is er geen kaart, geen lege plek en geen link in de balk Op deze pagina.
  Een wedstrijd hoort bij een club van de stand als de naam in de stand een van de namen van de club van die wedstrijd is: de naam, de andere spellingen en de tegenstander van elke wedstrijd tegen die club (`clubKeysOf`, vergeleken met `normaliseClubName`).
  De namen uit de eigen lijst van een club komen daar mee binnen, als tegenstander van de wedstrijden uit die jaren.
- **Waarom:** een club zonder wedstrijden zou een streepje krijgen alsof hij nog moet spelen, en dat klopt niet.
  Zodra de ontbrekende namen bij hun club horen, krijgen de oudere seizoenen de kaart zonder nieuwe code.
  Op de kopie van 25 november 2026 hebben het lopende seizoen en elk seizoen van 2003/04 tot en met 2025/26 behalve 2007/08 de kaart.
  De namen komen uit gegevens die de site al bewaart (alle wedstrijden en alle clubs, elk vijf minuten), dus de kaart vraagt niets per club aan de database.
- **Alternatieven:** ook de seizoenen 1990/91 tot 2002/03 tonen, met een streepje voor een club die niet aansluit; per club de eigen lijst met namen lezen, zoals de pagina van een club (een vraag aan de database per club per seizoen).
- **Later:** zie _De tabellen van een seizoen noemen een club met de naam uit zijn lijst_ (6 december 2026): de stand toont voor een club met een lijst de naam van het seizoen, en niet meer de schrijfwijze van de pagina van Wikipedia.
  De kaart vindt zijn wedstrijden nog steeds, want de namen van de lijst horen bij de namen van de club (`getStandoutRows` voegt ze toe).
