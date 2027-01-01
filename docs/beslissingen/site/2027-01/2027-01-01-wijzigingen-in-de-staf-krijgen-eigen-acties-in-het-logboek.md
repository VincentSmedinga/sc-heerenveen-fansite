# Wijzigingen in de staf krijgen eigen acties in het logboek

- **Datum:** 1 januari 2027
- **Besluit:** het logboek van Beheer krijgt `staff.add`, `staff.edit` en `staff.remove`, met een migratie.
- **Waarom:** de kolom `action` is een `enum`, en een regel in het logboek moet zeggen wat er gebeurde.
- **Alternatieven:** een bestaande actie gebruiken, wat de regels verkeerd zou benoemen.
