# De kopie krijgt geen citaat en geen toelichting bij een blokkade uit het logboek

- **Datum:** 1 januari 2027
- **Besluit:** de export kopieert `audit_log`, maar zet `detail` leeg bij `quote.add` en `quote.remove`, en `reason` leeg bij `supporter.block`.
- **Waarom:** het beheer schrijft bij een citaat de schermnaam, de woorden en de link in `detail`.
  Bij een blokkade kan `reason` vrije tekst over een fan zijn.
  De kopie laat `match_quotes` en `supporters` leeg, dus dit hoort er ook niet in.
- **Gevolg:** in de kopie staat bij die regels alleen de actie, het account, het nummer en de tijd.
  Een kopie die je al had, heeft deze teksten nog: haal een nieuwe.
- **Alternatieven:** het logboek leeg laten (dan zie je niet meer wie wat deed); niets doen (een citaat komt in de kopie).
