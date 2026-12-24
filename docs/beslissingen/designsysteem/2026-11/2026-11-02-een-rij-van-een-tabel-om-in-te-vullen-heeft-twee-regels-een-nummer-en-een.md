# Een rij van een tabel om in te vullen heeft twee regels, een nummer en een prullenbak

- **Datum:** 2 november 2026
- **Besluit:** een rij van `InputTable` heeft een of twee regels velden, naast het nummer van de rij en de knop om haar weg te halen.
  - Elk veld heeft zijn eigen zichtbare label, met de rij erin voor een schermlezer ("Minuut, doelpunt 2").
    De kolomkoppen zijn weg, want twee regels delen geen koppen.
  - Een kolom kiest zijn regel (`line`) en zijn ruimte (`width`: `default`, `narrow` of `natural`).
  - De rijkop is het nummer ("2"), met de naam voor een schermlezer ("Doelpunt 2"); de knop heet "Doelpunt 2 weghalen".
  - Een veld is een `control` in een `Field`, of een `group`, zoals een `RadioGroup`.
  - Een veld dat niet bij de rij past is `hidden`: het is niet te zien en gaat niet mee met het formulier, maar het houdt wat erin stond.
    De tabel zet het in een `fieldset` die `disabled` is, dus ook een groep gaat niet mee.
  - Waar de tabel smaller is dan 40 rem, is elke rij een blok met het nummer en de knop bovenaan.
    De breedte is die van de tabel zelf, zoals eerder.
- **Waarom:** de projecteigenaar wil een doelpunt op twee regels, eerst de minuut, de blessuretijd en de soort, dan het team en de speler (#615).
  Dat past niet onder kolomkoppen, en een veld dat wisselt tussen een lijst en een naam heeft een plek nodig waar het niet meetelt als het niet past.
  Een gedeactiveerde `fieldset` is HTML en werkt zonder JavaScript.
- **Nadeel:** de labels staan in elke rij, ook bij een lange lijst.
  Een tabel met veel rijen is langer dan er een met kolomkoppen zou zijn.
- **Alternatieven:** de kolomkoppen houden met twee kopregels; de regels hebben dan niets met elkaar te maken.
  Een veld weghalen uit de pagina als het niet past; dan is wat de redacteur typte weg bij een vergissing.
  Een attribuut `disabled` op elk veld apart; dan moet de aanroeper het bij elk soort veld onthouden.
- **Later:** zie _Een rij van een tabel om in te vullen kan omhoog en omlaag_ (13 november 2026): de knop naast de prullenbak is er niet meer alleen.
- **Later:** zie _Een rij van een tabel om in te vullen kan op één regel staan_ (19 december 2026): een tabel kan kiezen voor één regel per rij, met de kolomnamen één keer erboven.
  Zonder die keuze blijft dit besluit gelden.
