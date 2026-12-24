# Auto-fix: de Builder leest CI één keer

- **Datum:** 24 november 2026
- **Besluit:** de Builder probeert Auto-fix niet meer aan te zetten.
  Na het verslag van de reviewer leest hij CI één keer (`gh pr checks <nummer>`) en herstelt wat rood is, met dezelfde vrijheid als nu: herstel voor een controle die faalt, een conflict met `main`, de bevindingen van de reviewer en reacties van de projecteigenaar, zonder nieuw akkoord.
  Zet de projecteigenaar Auto-fix zelf aan, dan gelden de bestaande regels ervoor.
  Een Builder die wakker wordt, kijkt eerst met `get_status` of de pull request al is samengevoegd.
- **Waarom:** de app laat Auto-fix alleen toe op pull requests van het ingelogde account, en dat zijn de onze niet.
  Een controle die één keer na het verslag wordt gelezen, kost één beurt, en de rest komt via Auto-fix als de projecteigenaar die aanzet, of via de Coördinator.
- **Alternatieven:** alleen de projecteigenaar zet Auto-fix aan en de Builder leest CI niet; dan blijft een rode controle liggen tot iemand het ziet.
  De pull request vanaf het account van de projecteigenaar openen; dat kan niet, want een auteur keurt zijn eigen pull request niet goed.
  CI volgen met een lus; dat staat de app niet toe en kost elke keer een beurt.
- **Later:** sinds 25 november 2026 leest hij CI ook zonder reviewer één keer, na het openen, en wacht hij niet op een job die nog draait (zie _De Builder wacht niet op CI_).
- **Later:** zie _Agents openen pull requests vanaf het account van de projecteigenaar_ (29 november 2026): de Builder zet Auto-fix weer aan; hij leest CI nog steeds één keer.
