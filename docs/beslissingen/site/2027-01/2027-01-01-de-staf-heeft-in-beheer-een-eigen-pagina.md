# De staf heeft in Beheer een eigen pagina

- **Datum:** 1 januari 2027
- **Besluit:** de redactie houdt de staf van een seizoen bij op `/beheer/spelers/staf`, naast de spelers.
  Wijzigen is een link naar een eigen formulier.
  Weghalen zit achter een uitklap met een aparte knop om te bevestigen.
  De hoofdtrainers staan erbij om te lezen.
  Het logboek krijgt drie eigen acties, `staff.add`, `staff.edit` en `staff.remove`, met een migratie.
- **Waarom:** één formulier per pagina houdt elke fout bij zijn veld, en alles werkt zonder JavaScript.
  Hun periodes sturen ook Historie en de grafiek per seizoen, dus die bewerkt de redactie hier niet.
- **Alternatieven:** een formulier bij elke naam; de staf op de pagina Spelers; ook de hoofdtrainers bewerken; een bestaande actie van het logboek gebruiken, wat de regels verkeerd zou benoemen.
