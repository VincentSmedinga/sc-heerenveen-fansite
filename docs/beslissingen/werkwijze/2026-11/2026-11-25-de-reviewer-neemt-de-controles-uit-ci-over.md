# De Reviewer neemt de controles uit CI over

- **Datum:** 25 november 2026
- **Besluit:** de Reviewer draait lint, typecheck en tests niet zelf als CI dat doet.
  Alleen voor een vermoede bevinding of een overgeslagen controle draait de Reviewer iets.
- **Waarom:** CI draait ze al, de Builder wacht op het verslag, en de computer is gedeeld.
- **Nadeel:** het verslag kan er zijn voordat CI klaar is.
  De verplichte controle op `main` houdt een rode pull request dan nog tegen.
- **Alternatieven:** alleen de gerichte tests draaien, of alles zo laten; beide kosten tijd voor een uitkomst die CI al geeft.
