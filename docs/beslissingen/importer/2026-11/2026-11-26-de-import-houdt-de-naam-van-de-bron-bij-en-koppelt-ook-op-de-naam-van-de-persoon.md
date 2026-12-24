# De import houdt de naam van de bron bij en koppelt ook op de naam van de persoon

- **Datum:** 26 november 2026
- **Besluit:** de import mag de naam van de bron op een regel bijwerken, en wijzigt nooit een naam die de redactie aan een persoon gaf (#1697).
  Een naam is geen veld van de redactie meer.
  Koppelen op naam werkt met de naam van de bron en met de naam van de persoon.
  Daarbij wint de naam van de bron, en een naam van een persoon die bij twee regels past, koppelt niets (`rowsByName`).
- **Waarom:** een bron die de nieuwe schrijfwijze gebruikt, vindt dan dezelfde regel en maakt in dat seizoen geen tweede regel voor die persoon.
  Zonder merkteken op de naam blijft de naam van de bron gelijk aan wat de bron schrijft.
- **Alternatieven:** alleen op de naam van de bron koppelen (na een wijziging een tweede rij); de naam als veld van de redactie houden (de import kan de naam van de bron dan niet meer bijhouden, en de redactie krijgt afwijkingen over een naam die niemand ziet).
