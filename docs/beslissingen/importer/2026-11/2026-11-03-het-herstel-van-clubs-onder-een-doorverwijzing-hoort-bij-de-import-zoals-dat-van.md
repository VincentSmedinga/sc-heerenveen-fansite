# Het herstel van clubs onder een doorverwijzing hoort bij de import, zoals dat van de lijst

- **Datum:** 3 november 2026
- **Besluit:** de import voegt clubs waarvan de titel een doorverwijzing is, zelf samen aan het begin van een run, vóór een seizoen wordt gelezen, naast `repairClubs` voor de lijst met volledige namen (`repairKnownClubs`, dat `repairClubPages` draait).
  Er komt geen migratie die data verandert.
  - De import controleert elke club waarvan de titel nog niet in `club_pages` staat, één keer: een verzoek per titel.
  - Clubs die op hetzelfde artikel uitkomen, zijn één club, in een transactie per artikel.
    De club die blijft is die met het artikel, anders die met de meeste wedstrijden, anders de oudste, zoals bij `repairClubs`.
    Heeft geen club het artikel, dan krijgt de club dat als `wikipedia_page` en blijft staan: `BV De Graafschap` wordt het artikel `De Graafschap (voetbalclub)` en blijft de club `de-graafschap`.
  - De wedstrijden en de andere namen van de club die weggaat, gaan naar de club die blijft, en zijn titel en naam worden een titel in `club_pages` en een andere naam.
    De club die blijft houdt zijn slug en zijn naam.
  - Elke samenvoeging staat in het logboek met `Clubs:` vooraan, zoals `Clubs: merged club 'AZ' into club 'AZ'`.
    Een tweede run schrijft niets en vraagt niets.
  - Het herstel van de doorverwijzingen gaat vóór dat van de lijst, zodat twee clubs die één artikel zijn, geen waarschuwing "have an article each" meer geven.
    Faalt het, dan is dat een waarschuwing en gaat het herstel van de lijst door.
- **Waarom:** een migratie kan Wikipedia niet vragen, en de run schrijft elke samenvoeging in het logboek.
  Zo gebeurt het herstel op acceptatie en productie zonder dat iemand "Import seasons" start.
- **Alternatieven:** een eenmalig commando (het moet toch per omgeving gedraaid worden en laat geen regel in het logboek van de runs); met de hand samenvoegen met SQL (twee clubs nu, maar het is de oude weg die we juist willen vermijden).
