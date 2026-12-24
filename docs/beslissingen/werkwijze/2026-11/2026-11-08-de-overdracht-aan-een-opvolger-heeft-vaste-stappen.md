# De overdracht aan een opvolger heeft vaste stappen

- **Datum:** 8 november 2026
- **Besluit:** de skill `weekly-coordination` beschrijft de overdracht in deze volgorde:
  1. De nieuwe Coördinator staat klaar.
     De oude zet een overdrachtsnotitie in het geheugen (de stand van de issues en pull requests, wat er bouwt en bij wie, de open beslissingen voor de projecteigenaar, de lessen) en controleert die tegen GitHub en `list_sessions`.
  2. De oude geeft elke sessie die hij startte en die moet blijven draaien los met `detach_session`.
     Dat werkt alleen voor sessies die hij zelf startte, die de projecteigenaar niet verplaatste en die niet de worktree van een andere sessie delen; een sessie die hij niet kan losmaken, noemt hij in de notitie en aan de projecteigenaar.
  3. De oude hernoemt zichzelf met `set_session_title`, bijvoorbeeld "Coördinator XXI (overgedragen)".
     De nieuwe krijgt de titel zonder achtervoegsel.
     Een verzoek dat de oude daarna nog krijgt, geeft hij door aan de opvolger met `SendMessage`.
  4. De oude archiveert zichzelf met `archive_session` en `session_id` "self", pas nadat de nieuwe de notitie heeft gelezen en de projecteigenaar het goed vindt.
     Dat is de laatste stap, want de conversatie eindigt daarna.
- **Waarom:** een sessie die nog onder de oude hangt, wordt samen met hem gearchiveerd en meldt het einde van haar beurten aan een sessie die er niet meer is.
  Bij de laatste overdrachten werden Builders zo mee gearchiveerd, en bleef onduidelijk wie de actieve Coördinator was.
- **Alternatieven:** de oude Coördinator laten doorlopen tot zijn context vol is (verworpen: dat maakt elke beurt duurder).
- **Later:** dit vult _Zuinig werken is een regel, met harde grenzen_ aan: de overdrachtsnotitie in het geheugen blijft, de stappen eromheen zijn nieuw.
- **Later:** zie _De regels van het project blijven openbaar, de rollen komen uit de plugin `roles`_ (29 november 2026): de stappen staan nu in de plugin, niet meer in `weekly-coordination`.
