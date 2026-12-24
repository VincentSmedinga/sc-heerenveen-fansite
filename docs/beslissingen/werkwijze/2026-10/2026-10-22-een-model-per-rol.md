# Een model per rol

- **Datum:** 22 oktober 2026
- **Besluit:** elke rol heeft een standaardmodel:
  - de Coordinator: een sterker model dan de Builders (Opus of Fable), in een verse sessie per taak;
  - een Builder: Sonnet, en voor een issue dat veel oordeel vraagt over ontwerp of beveiliging een sterker model, dat de Coordinator in de opdracht noemt;
  - de Reviewer: Fable, via de regel `model` in `.claude/agents/reviewer.md` en op de aanroep die hem start, zodat hij een ander model gebruikt dan de Builder (herzien op 23 oktober 2026, zie _Reviewer op Sonnet, en niet bij verhalen of documentatie_);
  - sessies voor routinewerk, zoals het bijwerken van het bord: Haiku of Sonnet.
- **Waarom:** specificeren en plannen vragen oordeel: afwegingen, onduidelijkheden en samenhang tussen issues.
  Dat zijn weinig, korte sessies, dus het sterkere model kost weinig.
  Bouwen volgens een goede specificatie is werk waar Sonnet goed in is.
  De Reviewer controleert werk dat hij niet schreef; op hetzelfde model als de Builder deelt hij diens blinde vlekken.
  Een verse sessie per taak houdt de context klein.
- **Let op:** een sessie die de Coordinator start, gebruikt hooguit het model van de Coordinator.
  Een sterkere Builder kiest de projecteigenaar zelf in het modelmenu.
- **Alternatieven:** alles op één model, zoals tot nu toe (Sonnet).
  Dat is eenvoudig, maar de Reviewer deelt dan de blinde vlekken van de Builder en de specificaties krijgen geen sterker oordeel.
  Of overal het sterkste model; dat kost meer van de limiet van het abonnement voor werk dat een goede specificatie al grotendeels bepaalt.
- **Herzien:** als het verschil in de praktijk niet opweegt tegen de kosten, of de limiet van het abonnement knelt.
- **Later:** zie _Een Specifier voor een lang gesprek, en de Action List voor de status_ en _Zuinig werken is een regel, met harde grenzen_.
  Er is een rol bijgekomen, de Specifier, en de Coordinator start een verse sessie bij ongeveer 300.000 tokens in plaats van per taak.
- **Later:** zie _De regels van het project blijven openbaar, de rollen komen uit de plugin `roles`_ (29 november 2026): de Analyst (eerder de Specifier), de Designer, de Researcher en de Operator draaien op Sonnet; de modellen staan in het blok `## Roles` van `AGENTS.md`.
