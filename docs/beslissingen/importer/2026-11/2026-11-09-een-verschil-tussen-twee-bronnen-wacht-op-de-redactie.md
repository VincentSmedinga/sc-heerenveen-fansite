# Een verschil tussen twee bronnen wacht op de redactie

- **Datum:** 9 november 2026
- **Besluit:** zegt een tweede bron iets anders over een wedstrijd dan de bron waar de wedstrijd van komt, dan wordt dat een wachtende wijziging in `match_changes` (#974).
  De wedstrijd houdt de waarde van zijn eigen bron tot de redactie beslist.
  - Er komt één wijziging per deel dat verschilt: de aftrap, de uitslag of de gegevens.
    Ze heeft het deel, de twee waarden in woorden en het voorstel van de tweede bron, zoals een afwijking van de invoer van de redactie (`keepSourceDifferences` in `@fansite/db/source-differences`).
    De reden zegt welke bron de tweede is (`sourceDifferenceReasons`).
  - Hetzelfde verschil, met dezelfde twee waarden, komt er één keer: een volgende run telt het alleen opnieuw.
    Verandert een waarde, dan vervalt de wijziging en komt er een nieuwe.
    Is het verschil weg, of houdt de redactie het deel inmiddels zelf, dan sluit de wijziging zichzelf.
  - Alleen een mens beslist, in het beheer of met `import:changes`.
    De import neemt na zeven dagen niets over en er gaat geen mail uit.
  - Wijst de redactie het verschil af, dan komt het niet terug zolang beide waarden gelijk blijven.
    Een wijziging die vanzelf verviel of die werd overgenomen, telt daarbij niet.
  - Neemt de redactie de tweede bron over, dan laat de import van de eigen bron dat deel voortaan met rust (`readTakenOverParts`): de stap `matches` van `import:old-site`, en de import van Wikipedia voor een wedstrijd van Wikipedia.
    Anders zette de volgende run de oude waarde terug.
    De rest van zo'n wedstrijd van Wikipedia volgt de pagina zonder het oordeel van `classify-change.ts`, zoals bij een invoer van de redactie.
  - Thuis of uit hoort bij de uitslag: de regel van de uitslag noemt de thuisclub eerst, en het voorstel heeft dan ook `home`.
  - Leest de regel van een deel voor beide bronnen hetzelfde, zoals bij een andere dag met dezelfde aftrap, dan staat het veld dat verschilt erachter.
    Zo wordt elk veld dat `compareClaim` vergelijkt een wachtende wijziging, en is er geen regel `match difference` meer.
  - De doelpunten vergelijkt deze stap niet: die hebben hun eigen regels (#973).
- **Waarom:** een waarschuwing in `last_warning` is weg na de volgende run, en een regel in het logboek leest niemand terug.
  `match_changes` had het deel, het voorstel en het besluit al, dus het beheer en `import:changes` werken zonder nieuw scherm.
- **Alternatieven:** de tweede bron na zeven dagen overnemen, zoals bij de invoer van de redactie (de eigen bron is hier juist de baas); een eigen tabel voor deze verschillen (een tweede plek voor hetzelfde besluit); het overgenomen deel markeren in `match_edits` (die rij vraagt een account, en `import:changes` heeft er geen).
