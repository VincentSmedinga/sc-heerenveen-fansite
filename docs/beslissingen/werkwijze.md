# Werkwijze

## Drie rollen voor AI-agents

- **Datum:** 20 oktober 2026
- **Besluit:** AI-agents schrijven het meeste code, onder regie van de projecteigenaar, in drie rollen:
  - de Coordinator, de sessie waarmee de projecteigenaar overlegt.
    Die houdt het bord bij, specificeert issues en zet hooguit twee issues tegelijk in gang;
  - een Builder per issue, in een eigen branch en worktree;
  - de Reviewer, die elke pull request beoordeelt in een frisse context, met drie verplichte checklists.
- **Poorten:** de projecteigenaar keurt eerst de specificatie goed, daarna de pull request en het resultaat op de acceptatieomgeving (#6).
  Alleen de projecteigenaar voegt samen.
  Na twee reviewrondes beslist een mens.
- **Waar:** de afspraken staan in `AGENTS.md`, in het Engels, zoals al het gereedschap voor agents.
  `CLAUDE.md` laadt dat bestand en voegt niets toe.
  De regels voor mensen staan sinds #7 in `CONTRIBUTING.md` (zie _Bijdragegids voor mensen, AGENTS.md voor agents_).
- **Waarom:** het project mag niet meer tijd kosten dan het oplevert.
  Met vaste rollen en poorten weet elke sessie wat ze moet doen, en houdt de projecteigenaar de regie zonder alles zelf te doen.
  Een aparte reviewer, omdat wie zijn eigen werk controleert, zijn eigen fouten over het hoofd ziet.
  Twee rondes, zodat agents niet eindeloos heen en weer gaan.
  `AGENTS.md` is de gangbare plek voor afspraken met agents, en ook andere agents dan Claude Code lezen het.
- **Alternatieven:** één agent die alles doet, ook de review.
  Of de afspraken in `CLAUDE.md`, dat alleen Claude Code leest.
- **Later:** zie _De regels van het project blijven openbaar, de rollen komen uit de plugin `roles`_ (29 november 2026).
  De rollen komen nu uit de plugin `roles`, met meer rollen dan deze drie; de poorten en de grens van twee reviewrondes blijven.

## Bijdragegids voor mensen, AGENTS.md voor agents

- **Datum:** 21 oktober 2026
- **Besluit:** de regels voor mensen staan in `CONTRIBUTING.md`, in het Nederlands.
  `AGENTS.md` houdt de regels voor agents en verwijst naar de bijdragegids.
  `CLAUDE.md` laadt allebei.
- **Waarom:** de vrijwilligers zijn Nederlands, en wat zij lezen is Nederlands (zie _Nederlands voor bezoekers, Brits Engels voor code_).
  Eén plek per regel voorkomt dat de twee bestanden uit elkaar lopen.
- **Alternatieven:** alles in `AGENTS.md` houden en daar vanuit de bijdragegids naar verwijzen; maar dat bestand is Engels en voor agents geschreven.
  Of de regels in beide bestanden herhalen; dan lopen ze vroeg of laat uit elkaar.

## Gedragscode: de Contributor Covenant 2.0 in het Nederlands

- **Datum:** 21 oktober 2026
- **Besluit:** `CODE_OF_CONDUCT.md` is de officiële Nederlandse vertaling van de Contributor Covenant 2.0, met `fansite@heerenveen.org` als meldadres.
- **Waarom:** de Contributor Covenant heeft geen Nederlandse vertaling van 2.1 of 3.0, wel van 2.0.
  Een officiële vertaling hoeven we niet zelf te onderhouden of te verantwoorden.
- **Alternatieven:** zelf een Nederlandse vertaling van 2.1 maken; die zou onofficieel zijn.
  Of de Engelse tekst van 2.1 nemen, terwijl de vrijwilligers Nederlands lezen.

## Reviewer op Sonnet, en niet bij verhalen of documentatie

- **Datum:** 23 oktober 2026
- **Besluit:** de Reviewer draait standaard op Sonnet.
  Voor een pull request die de database, de importer, beveiliging, workflows of dependencies raakt, vraagt de Builder de projecteigenaar om Fable.
  Een pull request krijgt geen Reviewer als hij alleen Markdown of MDX in `docs/` of `packages/design-system/src/docs/` wijzigt, of verhalen (`*.stories.tsx`) zonder visuele wijziging, zoals een titel, een beschrijving of commentaar.
  Een verhaal dat iets visueels verandert, houdt zijn Reviewer.
  Twee bestanden zijn een uitzondering, omdat het de checklists van de Reviewer zelf zijn: `docs/toegankelijkheid.md` en `packages/design-system/src/docs/editorial.mdx`.
  Al het andere houdt zijn Reviewer, ook de bestanden voor agents en beveiliging: `.claude/`, `.github/`, `AGENTS.md`, `CONTRIBUTING.md` en `SECURITY.md`.
  Zonder Reviewer loopt de Builder de drie checklists zelf door en schrijft in de beschrijving "Geen reviewer: de pull request wijzigt alleen verhalen of documentatie." in plaats van de vakjes voor de review.
  De projecteigenaar kan altijd om een Reviewer vragen.
- **Waarom:** de limiet van het abonnement was weer bijna op.
  Een Fable-review van een wijziging van drie regels in een verhaal kostte ongeveer 72.000 tokens en 31 toolaanroepen.
  Bij documentatie en verhalen zonder visuele wijziging toetst CI de opmaak, de types en de build van Storybook, en dat is alles wat er te controleren valt.
  Bij een visuele wijziging in een verhaal ontbreekt die controle: `pnpm test:a11y` toetst alleen de pagina's van de site, en de tests van het designsysteem draaien de verhalen niet met axe.
  Daarom houdt zo'n verhaal zijn Reviewer.
- **Gevolg:** dit herziet het deel over de Reviewer in _Een model per rol_.
  De Reviewer deelt weer het model van de Builder, en dus ook diens blinde vlekken.
  Daarom blijft Fable voor wijzigingen waar een fout veel kost.
- **Alternatieven:** de Reviewer altijd op Fable laten, zoals voorheen.
  Of Opus voor de Reviewer; dat kost minder dan Fable en deelt de blinde vlekken van de Builder niet.
- **Herzien:** als Sonnet in de praktijk te veel mist, of de limiet niet meer knelt.
- **Later:** zie _Axe draait op elke story, in licht en donker_.
  Zodra die controle draait, toetst axe ook de stories.
  Een verhaal met een visuele wijziging houdt zijn Reviewer, want axe ziet geen hover, focus, alt-teksten of de redactieregels.
- **Later:** sinds 24 november 2026 vraagt niet de Builder maar de Coördinator de projecteigenaar om Fable, bij het goedkeuren van de specificatie, en staat het antwoord in de brief (zie _De reviewer op Fable staat vooraf in de brief_).
- **Later:** zie _De reviewer komt uit de plugin_ (29 november 2026): Sonnet en de pull requests zonder reviewer blijven, en de reviewer is nu `roles:reviewer`.

## Een model per rol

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

## Bouwen in plakken, per release

- **Datum:** 21 oktober 2026
- **Besluit:** we bouwen de site in dunne plakken.
  Elk issue levert iets op dat je op de acceptatieomgeving kunt zien, met alle lagen die het nodig heeft en niet meer.
  Releases vervangen de mijlpalen.
  Release 1, "Nieuws", is de kleinste site die we durven te lanceren: koppen met link en bronnaam uit de bronnen die we mogen gebruiken, met inloggen en verbergen in het beheer.
  Tabellen, componenten, pagina's en adapters komen met het eerste issue dat ze nodig heeft.
  Vier dingen zitten vanaf de eerste plak in: het weergavebeleid met de strengste standaardwaarden, een nette fetcher, automatische toegankelijkheidscontroles en een Content Security Policy die verzoeken naar derden blokkeert.
- **Waarom:** op het oude bord, laag voor laag, kwam het eerste zichtbare resultaat na ongeveer twintig issues.
  In plakken laat elke pull request iets zien, dus het derde controlemoment (het resultaat op acceptatie) betekent elke keer iets.
  Risico's komen vroeg boven: de eerste deploy gaf op de hosting problemen die CI niet zag, en de importer met cron en MariaDB op diezelfde hosting is het volgende onbekende.
  De issues worden kleiner, en een kleine site kan eerder live.
- **Gevolg:** de issues #8, #9, #11, #12, #20, #21, #22, #23 en #32 zijn vervangen door nieuwe issues (#69 tot en met #76) en gesloten als niet gepland; hun tekst staat in de nieuwe issues onder "Uit het oorspronkelijke plan".
  Een issue wordt dus niet omgebouwd, maar vervangen.
  Elk nieuw issue wordt gespecificeerd met de `specify`-skill als het begint.
  Daardoor kunnen twee Builders vaker over dezelfde bestanden gaan; de Coordinator zet daarom een issue naast een issue dat iets anders raakt.
- **Alternatieven:** laag voor laag blijven bouwen: eerst de database, dan de adapters, dan de site, dan het beheer.
  Het verbergen van een item bij de lancering met een opdracht op de server; dat is verworpen, omdat er bij de lancering inloggen en schermen zijn.

## Eén zin per regel

- **Datum:** 21 oktober 2026
- **Besluit:** in Markdown- en MDX-bestanden staat elke zin op een eigen regel, ook in een lijst.
  Dat geldt niet voor het sjabloon voor pull requests, en niet voor issues, beschrijvingen van pull requests en reacties: daar toont GitHub elke regelovergang.
- **Waarom:** een wijziging in één zin is dan één gewijzigde regel, en een reactie in een review wijst precies die zin aan.
  Wat je leest, verandert niet: Markdown voegt de regels van een alinea samen.
  Prettier laat de regelovergangen staan.
- **Overgang:** wat de pull requests voor de werkwijze toevoegen, heeft het al.
  De bestaande bestanden zetten we om in één aparte pull request.
- **Alternatieven:** regels afbreken op een vaste breedte, zoals 80 tekens; dan verschuift één woord extra de rest van de alinea.
  Of een hele alinea op één regel, zoals eerst; dan is elke wijziging een lange gewijzigde regel.

## Een eigen reviewer in plaats van Copilot-reviews

- **Datum:** 20 oktober 2026
- **Besluit:** een subagent van Claude Code, `.claude/agents/reviewer.md`, beoordeelt elke pull request, met drie verplichte checklists: code en beveiliging, toegankelijkheid, en redactie en bronbeleid.
  De Builder start de reviewer vanuit zijn worktree en geeft alleen het nummer van de pull request en van het issue mee.
  Het verslag is Nederlands en komt ongewijzigd als reactie bij de pull request.
  Copilot-reviews gebruiken we niet.
- **Alleen lezen:** het veld `tools` van een subagent kent alleen hele gereedschappen, zoals Bash, en geen losse opdrachten zoals `git diff`.
  Daarom laat een hook (`.claude/hooks/reviewer-bash.js`) alleen een vaste lijst opdrachten door: `git diff`, `log`, `show` en `status`, `gh` om te lezen, en lint, typecontrole, tests, builds en Playwright.
  De gewone instellingen voor permissies gelden daarna nog steeds.
- **Let op:** Claude Code voert de hook alleen uit in een map die je vertrouwt; dat vraagt het de eerste keer dat je het in de repository start.
  In een map die je niet vertrouwt, slaat het de hook zonder melding over, en bewaken alleen je permissies wat de reviewer mag draaien.
- **Checklists:** een subagent laadt `CLAUDE.md` en dus `AGENTS.md`, maar niet de checklists.
  Die leest de reviewer daarom zelf, elke keer.
- **Toegankelijkheid:** er is geen preview per pull request, dus de reviewer controleert op een lokale build of de Storybook-build.
  Zolang er geen Playwright met axe is (#25), controleert hij de code tegen de checklist en noemt hij wat een mens nog in de browser moet nakijken.
- **Waarom:** wie zijn eigen werk controleert, ziet zijn eigen fouten over het hoofd.
  Een frisse context zonder het verhaal van de Builder kijkt onbevangen.
  De reviewer kent onze checklists en draait de controles zelf.
- **Alternatieven:** Copilot-reviews op GitHub.
  Of reviews met de Claude GitHub Action; dat bekijken we later (#50).
- **Later:** zie _De toegankelijkheidscontroles draaien op de gebouwde site, in de bestaande CI-job_.
  Sindsdien draait de reviewer `pnpm test:a11y` in plaats van `pnpm exec playwright test`, en toetst axe de pagina's.
  Sinds 1 november 2026 draait hij ook die niet meer zelf: de uitkomst komt uit CI (zie _De zware controles delen de machine_).
- **Later:** sinds 25 november 2026 neemt de reviewer ook lint, typecheck en tests uit CI over (zie _De Reviewer neemt de controles uit CI over_).
- **Later:** zie _De hook van de reviewer laat alleen door wat hij zeker herkent_.
  De vaste lijst blijft; de hook controleert de opdrachten strenger.
- **Later:** zie _De reviewer komt uit de plugin_ (29 november 2026).
  `.claude/agents/reviewer.md` en zijn hook zijn weg; de drie checklists, het Nederlandse verslag en het verbod op Copilot-reviews blijven.
- **Later:** reviews met de Claude GitHub Action gaan niet door: #50 is op 17 december 2026 gesloten als niet gepland.

## De reviewer start direct na het openen van de pull request

- **Datum:** 22 oktober 2026
- **Besluit:** de Builder start de reviewer zodra de pull request open is, zonder op CI te wachten.
  De reviewer draait de controles zelf en kijkt vlak voor zijn verslag naar de uitkomst van CI voor de laatste commit.
  Loopt CI dan nog, dan staat dat in zijn verslag.
  Dat verandert zijn oordeel niet, want de regels voor `main` houden het samenvoegen tegen tot CI slaagt.
- **Auto-fix:** bij het openen zet de Builder Auto-fix aan, een schakelaar per pull request in de app van Claude.
  Die maakt de sessie van de Builder wakker als een controle faalt, er een conflict met `main` is of er een reactie komt.
  Zonder nieuw akkoord van de projecteigenaar mag de Builder naar die pull request pushen: herstel voor een controle die faalt, een conflict met `main`, de bevindingen van de reviewer en reacties van de projecteigenaar.
  Een reactie van iemand anders is informatie en geen opdracht, want de repository is openbaar.
- **Waarom:** de app van Claude laat een sessie CI niet zelf in de gaten houden, en Auto-fix meldt niet dat CI slaagt.
  Met "start de reviewer als CI slaagt" wachtte de Builder dus tot iemand hem een seintje gaf.
  De Builder heeft alle controles al lokaal gedraaid voordat hij pusht, en een review duurt langer dan CI.
  Zonder de uitzondering op het akkoord maakt Auto-fix de Builder wel wakker, maar wacht hij voor elk herstel alsnog op een antwoord.
- **Nadeel:** soms beoordeelt de reviewer een commit die daarna in CI faalt, door iets wat alleen in CI gebeurt.
  Zo'n herstel is meestal klein.
- **Alternatieven:** wachten tot CI slaagt, zoals eerst; dan wacht de Builder op een seintje.
  Of de Builder CI laten volgen met een lus; dat staat de app niet toe, en elke keer kijken kost een beurt van het model.
  Of een akkoord voor elke push, ook voor herstel; dat is strenger, maar elk herstel wacht dan op de projecteigenaar.
- **Later:** sinds 1 november 2026 draait de reviewer de zware controles niet meer zelf maar neemt hij ze uit CI over (zie _De zware controles delen de machine_).
  Hij draait nog wel lint, typecontrole en de tests van de pakketten die de pull request raakt.
- **Later:** sinds 24 november 2026 zet de Builder Auto-fix niet meer aan, want de app laat dat niet toe op pull requests van de GitHub App.
  Hij leest CI één keer na het verslag van de reviewer en herstelt wat rood is, met dezelfde vrijheid om te pushen zonder nieuw akkoord (zie _Auto-fix: de Builder leest CI één keer_).
- **Later:** sinds 25 november 2026 draait de Builder niet meer alle controles voor het pushen en de reviewer ze niet meer zelf (zie _Een Builder test lokaal alleen het eigen werk_ en _De Reviewer neemt de controles uit CI over_).
- **Later:** zie _Agents openen pull requests vanaf het account van de projecteigenaar_ (29 november 2026): de Builder zet Auto-fix weer aan, want de pull requests komen nu van het account van de projecteigenaar.
- **Later:** zie _De reviewer wacht tot elk verschil met het issue in het issue staat_ (14 december 2026): met een verschil zonder regel "Aangevuld" start de Builder de reviewer nog niet.
  Op CI wacht hij nog steeds niet.
- **Later:** zie _De reviewer start zonder te wachten op een regel "Aangevuld"_ (20 december 2026): ook met een verschil start de Builder de reviewer weer direct.

## Een agent start Storybook zelf, en werkt ook zonder

- **Datum:** 22 oktober 2026
- **Besluit:** voordat een agent met componenten bouwt of een story schrijft, raadpleegt hij de MCP-server van Storybook (zie _De MCP-server van Storybook draait als add-on in de dev-server_).
  Draait Storybook niet, dan start hij het zelf op de achtergrond, vanuit zijn eigen worktree.
  Waar de instructies van Storybook afwijken van onze afspraken, zoals CSF Next, winnen onze afspraken.
  Zonder server werkt hij vanuit de code, zoals nu.
  De reviewer gebruikt de server niet.
- **Waarom:** de server is een hulp, geen voorwaarde, dus een sessie loopt zonder Storybook niet vast.
  De algemene instructies van Storybook kennen onze afspraken niet.
  De reviewer leest de code, en die is de bron; met de server zou zijn review afhangen van een Storybook die in de juiste worktree draait.
- **Let op:** Claude Code maakt verbinding met de server als een sessie begint.
  Draaide Storybook toen niet, dan staat de server op "failed", en dat blijft zo als Storybook later start; we probeerden het meer dan dertig seconden.
  Pas Reconnect in `/mcp` of een nieuwe sessie brengt de gereedschappen.
  Een agent kan dat zelf niet.
  Het opstarten door de agent helpt dus de volgende sessie, of de huidige na een Reconnect van de projecteigenaar.
  Draait Storybook al bij het begin van een sessie, dan werkt alles meteen.
- **Later:** sinds 1 november 2026 draait Storybook in een worktree op een eigen poort, uit het blok van die worktree, dus twee worktrees kunnen er naast elkaar een starten (zie _Elke werkmap heeft een eigen database en eigen poorten_).
  De MCP-server in `.mcp.json` blijft op poort 6006, en toont dus alleen de Storybook van een checkout met de standaardpoorten.
- **Alternatieven:** de projecteigenaar houdt Storybook draaiend vanuit de hoofdmap, zodat de server er is als een sessie begint; dat is betrouwbaarder, maar een stap bij elke sessie, en de server toont dan de code van de hoofdmap in plaats van die van de worktree.
  Of in `AGENTS.md` alleen melden dat de server er is.
  Of de reviewer de hulpmiddelen voor documentatie geven; die lezen alleen.
- **Later:** zie _Agents lezen het designsysteem met storybook tools, niet met de MCP-server_ (7 december 2026): agents lezen de documentatie met `storybook tools` en starten Storybook er niet meer voor.
  Dat onze afspraken winnen van de instructies van Storybook, en dat de reviewer de code leest, blijft.

## Een branch bekijk je met pnpm review, in één vaste map

- **Datum:** 22 oktober 2026
- **Besluit:** `pnpm review <pull request of branch>` zet de branch klaar in één vaste map naast de repository.
  Hij stopt de site en Storybook van de fansite die op poort 3000 en 6006 draaien, start daar de site en Storybook van die branch, en opent ze in je browser.
  In ontwikkeling tonen het tabblad en Storybook de naam van de branch.
  De opdracht migreert en seedt de lokale database, maar importeert niet.
- **Waarom:** de projecteigenaar raakte de weg kwijt tussen worktrees, poorten en branches.
  Eén map en vaste adressen betekenen dat `localhost` altijd de branch toont die je het laatst startte, en de naam in het tabblad bevestigt dat.
  Zonder import start het snel, en doet het geen verzoeken bij de bron.
- **Gevolg:** houdt iets anders dan de fansite een van de poorten bezet, dan stopt de opdracht met een melding en verandert hij niets.
  Een pull request van een fork neemt hij niet, want hij draait de code van de branch op je computer.
  De naam van de branch komt in de omgevingsvariabele `REVIEW_BRANCH`, en alleen `next dev` en `storybook dev` lezen die.
- **Later:** een eigen paar poorten per branch, een van de alternatieven hieronder, hebben de worktrees van agents sinds 1 november 2026 wel (zie _Elke werkmap heeft een eigen database en eigen poorten_).
  `pnpm review` blijft op 3000 en 6006 en op de database `fansite`, want het is voor de projecteigenaar; de reviewmap krijgt met `WORKTREE_NAME` leeg de standaardwaarden.
- **Alternatieven:** `pnpm dev` in elke map, die zegt welke map een poort bezet; dan zoek je de worktree nog zelf.
  Of startconfiguraties voor de app van Claude; dan botsen de poorten tussen sessies.
  Of een eigen paar poorten per branch, zodat je branches naast elkaar ziet.
  Of bij elke start ook importeren.

## pnpm review neemt ook lokale branches en opent de pagina die de branch verandert

- **Datum:** 23 oktober 2026
- **Besluit:** `pnpm review <branch>` neemt een branch die op je computer staat zoals hij daar is, dus ook met commits die nog niet gepusht zijn.
  Bestaat de branch alleen op GitHub, of geef je het nummer van een pull request, dan neemt hij de laatste commit van GitHub.
  De site en Storybook openen op de pagina die de branch verandert.
  Die zoekt de opdracht uit de bestanden die van `main` verschillen: een pagina in `apps/site/src/app` voor de site, en de documentatie van het onderdeel of document in `packages/design-system` voor Storybook.
  Verandert de branch geen pagina, dan opent hij de beginpagina.
- **Waarom:** de projecteigenaar wil werk bekijken dat nog niet is gepusht, en niet elke keer zelf naar de goede pagina zoeken.
- **Gevolg:** een lokale branch wint van de branch op GitHub, ook als die achterloopt.
  De samenvatting zegt hoeveel commits de lokale branch voor of achter loopt.
  Wijzigingen die niet zijn gecommit, ziet de review-map niet.
  De opdracht vraagt Storybook zelf naar zijn lijst met pagina's (`/index.json`), dus een nieuw onderdeel vindt hij zonder aanpassing.
- **Alternatieven:** altijd de branch van GitHub nemen.
  Of een vlag om te kiezen tussen lokaal en GitHub.
  Of altijd de beginpagina openen.

## Wekelijkse iteraties naast de mijlpalen

- **Datum:** 23 oktober 2026
- **Besluit:** het bord krijgt een veld Iteratie met iteraties van een week, van maandag tot en met zondag, genoemd naar het weeknummer: "Week 43".
  De eerste is week 43 (19 oktober 2026), de week van het eerste werk.
  Het veld loopt vier weken vooruit.
  Een issue krijgt de iteratie van de week waarin het Bezig wordt.
  Wat op maandag nog open is, gaat mee naar de nieuwe week.
  Een gesloten issue houdt de iteratie van de week waarin het dicht ging.
  Issues die nog Te doen zijn, hebben geen iteratie.
  Er is geen maximum aantal issues per iteratie.
- **Waarom:** een mijlpaal zegt wat erin zit, een iteratie zegt wanneer we eraan werken.
  Release 1 heeft veertien open issues die even zwaar lijken, en de mijlpalen hebben geen datum.
  Een weekweergave laat zien waar we mee bezig zijn, en per week is te zien hoeveel er klaar kwam.
  De projecteigenaar werkt in vlagen, dus een limiet of een vaste planning zou alleen regels toevoegen.
- **Gevolg:** een issue heeft hoogstens één mijlpaal en één iteratie, en de twee staan los van elkaar.
  Alle 53 issues die tot nu toe klaar zijn, staan in week 43, dus de weken zeggen voorlopig weinig over de snelheid.
  Op maandag verplaatst de coördinator de open issues van vorige week naar de nieuwe week.
  Releaseversies van release-please horen niet bij een iteratie: alleen issues hebben er een.
- **Alternatieven:** geen iteraties, alleen mijlpalen.
  Iteraties van twee weken, die voor onze doorloop te lang zijn.
  Kanban met een grens aan het werk in uitvoering, zonder tijdvak.
  Een maximum van vier issues per iteratie, dat bij werken in vlagen alleen in de weg zit.

## Screenshots staan op een eigen branch, niet in de repository

- **Datum:** 25 oktober 2026
- **Besluit:** de screenshots bij een pull request staan op de branch `pr-screenshots`, één map per pull request (`pr-<nummer>/`), en worden in de beschrijving ingesloten.
  De branch is een orphan-branch met alleen een `README.md` en die mappen, en wordt nooit samengevoegd of verwijderd.
  De Builder zet de plaatjes er zelf op, zonder tweede toestemming: dat is een uitzondering op het punt Go-ahead in `AGENTS.md`.
  Een wijziging die bezoekers zien, krijgt één tot drie screenshots; een wijziging die niemand ziet, zegt dat in de beschrijving.
- **Waarom:** GitHub kan vanaf de opdrachtregel geen plaatjes aan een beschrijving hangen, en een agent moet het zelf kunnen.
  Op `main` horen ze niet: elk plaatje zou de repository voor altijd groter maken en komt in het commitbericht van de squash.
  Een eigen branch laat de geschiedenis van `main` schoon en laat de plaatjes in de beschrijvingen werken.
- **Alternatieven:** de plaatjes in `docs/` of `apps/site`; die vervuilen `main`.
  Een commentaar waar de eigenaar de plaatjes zelf in sleept; dat is niet te automatiseren.
  Bijlagen van een workflow; die verlopen en staan niet in de beschrijving.

## Alleen verzonnen gegevens in een screenshot

- **Datum:** 25 oktober 2026
- **Besluit:** een screenshot toont de gebouwde site met de verzonnen testgegevens van de e2e-tests of een story, nooit een echte forumdiscussie, een schermnaam of gegevens van de hosting.
  `pnpm screenshots` neemt daarom alleen een build op deze computer aan.
- **Waarom:** de repository is openbaar, en een plaatje blijft staan, ook als de pull request gesloten wordt.
  Wat we niet openbaar maken, zetten we niet in een plaatje (_geen persoonsgegevens in code, tests, testgegevens of logs_).
- **Alternatieven:** echte koppen en discussies tonen; die zijn herkenbaarder, maar bevatten namen van leden en kunnen later aanleiding geven tot een verwijderverzoek.

## Licht is genoeg, donker alleen met een reden

- **Datum:** 25 oktober 2026
- **Besluit:** een screenshot is standaard licht.
  Donker komt erbij als de wijziging over het thema of de kleuren gaat, of als iets in donker te zien is wat in licht niet te zien is.
  Er komen geen kopieën van hetzelfde plaatje waar alleen het thema verschilt.
- **Waarom:** in de meeste wijzigingen, zoals een nieuwe pagina, een lijst of een knop, is het thema niet wat verandert.
  Een tweede plaatje vertelt de eigenaar dan niets en kost bytes in de repository voor altijd.
  Wie het donkere thema wil nakijken, kan dat in Storybook en met axe, die beide thema's controleren.
- **Alternatieven:** altijd licht en donker, zoals het andere project vaak doet; dat verdubbelt de plaatjes.
  Nooit donker; dan mist een wijziging aan het thema precies wat ze wil laten zien.

## Een telefoon en een smal bureaublad, zo klein als kan

- **Datum:** 25 oktober 2026
- **Besluit:** de standaardbreedtes zijn 390 pixels (telefoon) en 900 pixels (bureaublad), zonder dubbele resolutie, als PNG zonder overbodige gegevens.
  Mappen van samengevoegde pull requests blijven op `pr-screenshots` staan, want ze staan in de beschrijvingen van gesloten pull requests.
  Is de branch groter dan 100 MB, dan kijken we opnieuw.
- **Waarom:** een kleinere breedte bespaart bytes, en wat in 900 pixels past, past in elke breedte daarboven.
  Een tablet voegt voor een eerste blik weinig toe; wie de opbouw tussen telefoon en bureaublad wil zien, vraagt er een.
- **Alternatieven:** 1200 pixels voor een bureaublad, zoals eerst voorgesteld; dat is een derde groter in elke richting.
  Een tablet erbij.

## Een klein script in plaats van een wegwerptest per Builder

- **Datum:** 25 oktober 2026
- **Besluit:** `pnpm screenshots` maakt de plaatjes met de Playwright die er al staat, voor een lijst met paden of stories.
  Het start geen server en voegt geen dependency toe.
- **Waarom:** anders schrijft elke Builder zijn eigen wegwerptest, met elk eigen breedtes en bestandsnamen, en vergeet hij de breedte of kiest hij donker zonder reden.
- **Alternatieven:** alleen beschrijven in `AGENTS.md`, zoals het andere project; dat is minder code, maar elke Builder bedenkt de test opnieuw.
- **Later:** sinds 24 november 2026 vraagt de Builder voor de eerste push ook geen akkoord meer (zie _Een Builder pusht en opent de pull request zonder akkoord_); het punt Go-ahead in `AGENTS.md` heet nu _Push and merge_, en de plaatjes blijven zonder tweede toestemming.

## Een laatste controle van de Builder vóór de eerste push

- **Datum:** 25 oktober 2026
- **Besluit:** `AGENTS.md` heeft een sectie _The final check_ voor de Builder, vlak voordat hij om de go-ahead vraagt.
  Elk punt is een opdracht of een blik van een minuut:
  - alles is gecommit;
  - elk acceptatiecriterium staat naast de diff;
  - de tekst die de wijziging verving, is overal gezocht;
  - de rooktest is gedraaid;
  - de beslissingen en hun regels "Later" kloppen;
  - de beweringen in tekst en commentaar kloppen met de code;
  - nieuw gedrag heeft een test;
  - de toegankelijkheid is nagelopen;
  - twee zoekopdrachten vinden te brede commentaarregels en twee zinnen op één regel.

  `CONTRIBUTING.md` zet de rooktest bij _De controles_.
  CI draait hem, en `pnpm test` niet.
  Voor de breedte van commentaar in JavaScript en TypeScript komt een ESLint-regel in een eigen pull request.
  De zoekopdracht blijft voor CSS.

- **Waarom:** de reviewer schreef 87 verslagen over de pull requests #103 tot en met #241.
  Daarin staan 123 bevindingen.
  16 van de 68 eerste verslagen hadden er geen.
  Het meeste is klein en komt steeds terug:
  - tekst of een beslissing die na de wijziging niet meer klopt: 46 keer;
  - een wijziging die afwijkt van het issue zonder dat het issue is bijgewerkt: 14 keer, waarvan 7 Blokkerend;
  - een rooktest of testlijst die niet is aangepast: 11 keer, waarvan 4 Blokkerend en rood in CI;
  - Nederlands dat niet loopt, of twee zinnen op één regel: 13 keer;
  - commentaarregels die ruim breder zijn dan 120 tekens: 6 keer.

  De rooktest stond niet bij _De controles_, dus de Builder draaide hem niet.
  De eerste zoekopdracht vindt de te brede regels in alle zes de pull requests waar de reviewer ze vond (#166, #184, #198, #210, #238 en #240).
  De tweede vindt de twee regels met twee zinnen van #150.
  De zin met een komma van #210 vindt ze niet; die blijft aan de Builder en de reviewer.

- **Alternatieven:** alleen een ESLint-regel (`max-len`) voor de breedte van commentaar; die ziet CSS niet, en op 120 tekens vindt hij 317 regels in de code van nu.
  Een eigen script dat de diff controleert; dat is code om te onderhouden voor iets wat twee regels doen.
  Niets doen en de reviewer deze dingen laten melden; dat kost een reviewronde per pull request, en de limiet is twee.
- **Later:** sinds 24 november 2026 loopt de Builder de laatste controle door vlak voordat hij zelf pusht, niet voordat hij om de go-ahead vraagt (zie _Een Builder pusht en opent de pull request zonder akkoord_).
- **Later:** sinds 25 november 2026 is de rooktest geen punt van de laatste controle meer; de Builder draait hem alleen na een wijziging in `smoke.js` (zie _Een Builder test lokaal alleen het eigen werk_).
- **Later:** zie _De reviewer wacht tot elk verschil met het issue in het issue staat_ (14 december 2026): de sectie heeft opdrachten voor open vakjes, oudere beslissingen en woorden als "every", en de reviewer wacht op de regel "Aangevuld".
- **Later:** zie _De reviewer start zonder te wachten op een regel "Aangevuld"_ (20 december 2026): de opdrachten blijven, en de reviewer wacht niet meer op de regel "Aangevuld".

## Skills voor de stappen van de rollen, regels blijven in AGENTS.md

- **Datum:** 26 oktober 2026
- **Besluit:** skills in `.claude/skills/` leggen de volgorde van de stappen vast.
  Voor de Builder: `builder-workflow` voor elk issue, `review-pr` voor de reviewer na het openen van de pull request, `add-source` voor een nieuwe bron, `pr-screenshots`, `write-story` voor een component met zijn stories en `record-decision`.
  Voor de Coordinator: `specify`, `weekly-coordination` en `release-notes`.
  `write-dutch` is voor iedereen die openbare tekst schrijft.
  Een skill verwijst naar `AGENTS.md` en `CONTRIBUTING.md` en herhaalt hun regels niet; hij voegt de stappen toe die eerder werden overgeslagen.
  De regels zelf blijven in die twee bestanden.
- **Waarom:** acht pull requests voegden een bron toe en raakten steeds dezelfde bestanden.
  Elke Builder moest de lijst opnieuw samenstellen uit de bronnenlijst, de README van de importer en de beslissingen.
  De stappen rond het openen van een pull request stonden verspreid over `AGENTS.md`, het sjabloon en de geheugens van de projecteigenaar, en Builders sloegen ze over: de vakjes in het issue, het openen als de GitHub-app en het plaatsen van het verslag van de reviewer vóór de verbeteringen.
  Een skill laadt alleen als hij nodig is, zodat `AGENTS.md` niet langer wordt.
- **Nadeel:** een stap staat nu in een skill en de regel erachter in `AGENTS.md`, en ze kunnen uit elkaar lopen.
  Wie een regel wijzigt, zoekt daarom ook in `.claude/skills/`.
- **Alternatieven:** alles in `AGENTS.md` laten staan; dat wordt een lang bestand dat elke sessie leest, ook als de Builder het niet nodig heeft.
  Of de stappen in de briefing van de Coordinator zetten; die moet ze dan elke keer opnieuw schrijven en vergeet er een.
- **Later:** zie _De regels van het project blijven openbaar, de rollen komen uit de plugin `roles`_ (29 november 2026).
  `builder-workflow`, `review-pr`, `specify`, `weekly-coordination`, `record-decision`, `pr-screenshots` en `clean-up` zijn weg, want de plugin heeft die stappen; `add-source`, `write-story`, `write-dutch` en `release-notes` blijven.

## CI slaat de controles van de site over bij wijzigingen die ze niet raken

- **Datum:** 26 oktober 2026
- **Besluit:** bij een pull request die alleen `docs/`, `.claude/`, `AGENTS.md`, `CONTRIBUTING.md`, `README.md`, `apps/importer/` of `apps/design-system-mcp/` wijzigt, slaat CI de rooktest en de toegankelijkheidscontrole (de e2e-tests) over.
  Alles anders draait alles, en `main` draait altijd alles.
  Het script `scripts/ci-changes.js` beslist, en het log zegt in een regel wat en waarom.
  De regels, van de veiligste naar de ruimste:
  - Alleen een pull request kan overslaan.
    Een push naar `main` en een handmatige run draaien alles.
  - Een pull request met het label `volledige controle` draait alles.
  - Zijn de gewijzigde bestanden niet te bepalen, of zijn er geen, dan draait alles.
  - Overslaan mag alleen als elk gewijzigd bestand in de lijst hierboven staat.
    Een bestand dat het script niet kent, draait alles.
  - Een `package.json` of een `tsconfig`, ook binnen die mappen, draait alles.
    Een dependency of een compileroptie verandert wat de site bouwt.
- **Waarom:** de twee controles kosten ongeveer 150 van de 268 seconden van de opdracht en raken zulke wijzigingen niet.
  Van de laatste 60 samengevoegde pull requests (26 oktober 2026) sloeg het script er 9 over: #326, #322, #319, #275, #273, #268, #242, #237 en #217.
  Dat is 15%, gemiddeld ongeveer 25 seconden per pull request, en 2,5 minuut voor wie in die 15% zit.
  De winst zit vooral in een reeks kleine wijzigingen achter elkaar.
  Een standaard die alles draait, houdt de kans op een gemiste fout klein: wat het script niet kent, draait mee.
  Lint, typecheck, `pnpm test` (ook de tests van de importer en de pakketten), de build en de controle van de titel draaien altijd.
- **Importer:** `apps/importer/` is de enige map in de lijst die de site raakt, want `assemble` bundelt de importer in de map voor de host.
  De test van die bundel staat in de tests van de importer (`bundle.test.ts`), die `pnpm test` altijd draait.
  De workflow van de acceptatie draait de bundel bij elke samenvoeging naar `main`.
- **Hoe:** de stap `Decide which checks of the site and the stories to run` zet `site=true` of `site=false` in de uitvoer.
  De twee stappen hebben `if: steps.changes.outputs.site != 'false'`, dus een uitvoer die ontbreekt draait ze ook.
  We hebben het label gekozen en niet een regel in de beschrijving: je ziet het op de pull request en je zet het zonder de beschrijving te wijzigen.
  Het script vraagt de labels bij elke run aan GitHub, dus een label dat na het openen is gezet, telt bij een nieuwe run van de opdracht.
- **Let op:** de opdracht "Lint, typecheck, test and build" blijft één opdracht die altijd meldt.
  Een stap die met `if` wordt overgeslagen, telt voor de regels van `main` als geslaagd.
  Een `paths`-filter op de workflow start de opdracht niet, en een vereiste controle die nooit meldt blokkeert het samenvoegen.
- **Alternatieven:** per spec of per pagina kiezen; bijna elke wijziging raakt gedeelde code, dus de winst is klein en de regels zijn veel.
  Kiezen op grond van de dekking van elke test; dat kan, maar het is zwaar en broos.
  Een `paths`-filter; dat blokkeert het samenvoegen.
  Niets doen; elke documentatiewijziging wacht dan ruim vier minuten.
- **Later:** CI is sinds 31 oktober 2026 opgesplitst in jobs naast elkaar; zie _CI draait in parallelle jobs, met één afsluitende controle_.
  De stap _Check the site_ en de stories zijn nu jobs met een `if` op de uitvoer van _Decide which checks to run_, en de regels van het script zijn gelijk gebleven.
- **Later:** sinds 22 november 2026 draait `main` niet meer altijd alles.
  Een push naar `main` slaat de controles over als de boom van de squash-commit gelijk is aan die van de groene head-commit van zijn pull request; zie _CI op `main` slaat controles over die de pull request al deed_.
  Een handmatige run draait nog altijd alles.

## CI toetst de stories alleen bij wijzigingen die ze raken

- **Datum:** 27 oktober 2026
- **Besluit:** de stap `pnpm test:stories` in CI (zie _Axe draait op elke story, in licht en donker_) draait bij een pull request alleen als een gewijzigd bestand in `packages/design-system/` staat, of `pnpm-lock.yaml`, `pnpm-workspace.yaml` of `.github/workflows/ci.yml` is.
  Een push naar `main`, een handmatige run, het label `volledige controle`, een lege of onbekende lijst en een pad dat we niet vertrouwen draaien hem altijd.
  Het script `scripts/ci-changes.js` beslist, naast de controles van de site, en het log zegt er een eigen regel over.
  De regels van _CI slaat de controles van de site over bij wijzigingen die ze niet raken_ gelden voor de site en veranderen niet.
- **Waarom:** de stories staan in het designsysteem en hangen af van de versies van Storybook, Vitest, axe en de browser.
  Een wijziging in `apps/site/` of `docs/` raakt ze niet, en de stap kost lokaal ongeveer 16 seconden en in CI 44 seconden (pull request #357).
  Het lockfile en de workflow staan erbij, omdat een nieuwe versie of een gewijzigde stap de controle zelf verandert.
- **Chrome:** de controle gebruikt in CI het Google Chrome van de runner (`channel: 'chrome'`) en lokaal het Chromium van Playwright, zoals de controle van de site.
  Zo hoeft CI geen browser te installeren.
- **Alternatieven:** de stap altijd draaien (eenvoudiger, maar elke pull request betaalt ervoor); de regel van de site hergebruiken (dan draait hij ook bij elke wijziging in de site, die de stories niet raakt).
- **Later:** sinds 22 november 2026 draait een push naar `main` hem niet als de code al is getoetst door zijn pull request; zie _CI op `main` slaat controles over die de pull request al deed_.
- **Later:** sinds 30 november 2026 draait hij ook bij een wijziging in `packages/shared/`, en publiceert zo'n wijziging het designsysteem opnieuw.
  Het designsysteem gebruikt sinds #1760 de functie uit dat pakket die een getal schrijft.
- **Later:** dezelfde dag verviel dat weer, want het designsysteem hangt niet meer van `packages/shared` af (#1779); zie _Het designsysteem hangt van geen pakket van de Fansite af_ in `designsysteem.md`.

## CI draait in parallelle jobs, met één afsluitende controle

- **Datum:** 31 oktober 2026
- **Besluit:** CI is niet meer één lange job maar zes jobs naast elkaar, en een afsluitende controle die de regels voor `main` zien.
  - _Decide which checks to run_ draait `scripts/ci-changes.js`;
  - _Lint_;
  - _Typecheck and build_: de typecontrole, `pnpm build` en de map voor de host (`assemble`), die de jobs van de site als artifact krijgen;
  - _Migrate, seed and test_: de migraties en de seed op een lege database, en `pnpm test`;
  - _Check the stories with axe_;
  - _Check the site_ in vier delen, elk met een eigen MariaDB: de tests van het project `chromium` in drie delen (`--shard=1/3` tot `3/3`), en het deel met de tests die een artikel schrijven (`chromium-writing --no-deps`) samen met de rooktest;
  - _Lint, typecheck, test and build_ wacht op alle andere en is de controle die de regels voor `main` eisen.
    De naam blijft dezelfde, en ook _Build Storybook_ en _Conventional Commits title_ zijn niet veranderd.
- **De afsluitende controle:** hij draait altijd (`if: always()`) en `scripts/ci-gate.js` beslist.
  Elke job moet zijn geslaagd.
  Alleen de stories en de jobs van de site mogen zijn overgeslagen, en alleen als _Decide which checks to run_ dat zei.
  Een overgeslagen job die had moeten draaien, een afgebroken run en een job die ontbreekt maken hem rood.
  GitHub rekent een overgeslagen job als geslaagd en slaat een job over waarvan de voorganger faalde, dus de afsluitende controle kan niet gewoon op de andere wachten.
  Een deel van de e2e-tests dat faalt, maakt de job _Check the site_ en dus de afsluitende controle rood: [run 41244284495](https://github.com/VincentSmedinga/sc-heerenveen-fansite/actions/runs/41244284495) liet dat zien met een test die met opzet faalde.
- **Delen:** `--shard` over alle projecten werkt niet.
  `chromium-writing` hangt af van `chromium`, en Playwright zet dan alle 405 tests in het eerste deel.
  Deel 2 van 2 draaide nul tests en meldde een groene run met exitcode 0 (31 oktober 2026, runs 41240738753 en 41240746178).
  Daarom delen we alleen `chromium` en draait het schrijfproject apart, met een eigen database: geen andere test ziet het artikel dat het publiceert, net als voorheen.
  `scripts/ci-e2e-report.js` laat een deel falen dat geen test draaide of waarvan een test faalde of is overgeslagen.
  Een test in `scripts/ci-changes.test.js` controleert dat de delen 1/n tot n/n er allemaal staan en dat de afsluitende controle op elke job wacht.
- **Gemeten (31 oktober 2026, volle run, in seconden):** de klok van de eerste tot de laatste job, en de som van de seconden van alle jobs.

  | Indeling                                                      | Klok              | Som               |
  | ------------------------------------------------------------- | ----------------- | ----------------- |
  | Eén job (mediaan van 10 runs op `main`)                       | 632               | 632               |
  | Eén job (mediaan van 10 runs van pull requests)               | 571               | 571               |
  | Eén job (`main`, handmatig, hetzelfde uur als de nieuwe runs) | 707               | 707               |
  | Jobs naast elkaar, e2e in één job, twee workers (1 run)       | 480               | 791               |
  | Idem met vier workers (1 run)                                 | 452               | 819               |
  | Twee delen, rooktest los (mediaan van 7 groene runs)          | 314               | 923               |
  | Drie delen, rooktest bij het schrijfdeel (3 groene runs)      | 229 (223 tot 249) | 838 (818 tot 933) |

  De mediaan per stap van de oude job (seconden, laatste 10 geslaagde runs op `main` / van pull requests):

  | Stap                               | `main` | pull requests |
  | ---------------------------------- | ------ | ------------- |
  | Containers starten                 | 12     | 11            |
  | Checkout, pnpm en Node             | 10     | 9,5           |
  | Installeren                        | 3      | 3             |
  | `pnpm lint`                        | 35     | 33,5          |
  | `pnpm typecheck`                   | 21     | 21            |
  | Migreren en seeden                 | 2      | 2             |
  | `pnpm test`                        | 112,5  | 107           |
  | De stories met axe                 | 77,5   | 81            |
  | `pnpm build`                       | 18,5   | 18            |
  | De rooktest                        | 38     | 38            |
  | De toegankelijkheidscontrole (e2e) | 288,5  | 242           |

  Met drie delen is de klok 64% korter dan de mediaan op `main`, 60% korter dan die van pull requests en 68% korter dan de run van hetzelfde uur.
  De som is 33%, 47% en 19% hoger.
  De grens van 15% meer minuten halen we dus niet; het issue zegt dat de klok dan wint.
  De repository is openbaar, dus de minuten van de runners kosten voor zover bekend niets.
  Meer jobs betekent meer opstarttijd: elke job kost 13 seconden (zonder database) tot 27 seconden (met MariaDB) aan checkout, pnpm, Node, installatie en containers.
  Twee delen kosten niet minder minuten (863 en 897 seconden in twee runs) en maken de klok ongeveer 70 seconden langer, dus we nemen er drie.

- **Wat ook is geprobeerd:**
  - Vier workers per runner in plaats van twee: 7% sneller voor de e2e-job (373 tegen 401 seconden) en meer kans op wankele tests onder belasting; niet gehouden.
  - De cache van Next (`apps/site/.next/cache`): `pnpm build` duurde 15 in plaats van 19 seconden; niet gehouden.
  - De browsers van Playwright cachen: niet van toepassing, want CI gebruikt het Google Chrome van de runner (zie _CI gebruikt de Chrome van de runner_).
  - Elk deel zelf laten bouwen in plaats van de map als artifact te delen: de build kost 19 seconden en `assemble` 1 seconde per deel, tegen 4 seconden uploaden en 1 tot 3 seconden downloaden.
    Het artifact is goedkoper (19 MB).
  - Een stap die dubbel draait: `pnpm typecheck` en het begin van `pnpm build` deden allebei `tsc -b`.
    De typecontrole zit nu in dezelfde job als de build, die haar dan klaar vindt (ongeveer 20 seconden minder).
  - De rooktest in een eigen job: 70 seconden voor 39 seconden werk; nu een stap in het kleinste deel, wat 40 seconden scheelt.
- **Pull requests die alleen documentatie wijzigen:** de regels van `scripts/ci-changes.js` en zijn tests zijn niet veranderd.
  Zo'n run duurt 162 seconden (som 258) tegen 214 seconden (mediaan van 5 runs) in de oude indeling; de som is hoger door het opstarten van de jobs.
  [Pull request 521](https://github.com/VincentSmedinga/sc-heerenveen-fansite/pull/521) laat het zien: de stories en de jobs van de site zijn overgeslagen, en de afsluitende controle slaagt.
- **Waarom:** de eigenaar wacht op de klok, niet op de minuten.
  De e2e-tests (288 van de 632 seconden) bepaalden alles, en ze rekenen op de processor van de runner; meer workers op dezelfde runner helpen weinig, meer runners wel.
- **Gevolg:** de afsluitende controle is de enige naam die de regels voor `main` zien.
  Wie een job hernoemt, laat die naam staan.
  Een job die niet in de lijst `needs` van de afsluitende controle staat, kan falen zonder dat `main` het merkt; een test controleert dat.
- **Alternatieven:** de job laten zoals hij was (de wachttijd blijft elf minuten); alleen de stappen van de site naar een eigen job verplaatsen (de klok wordt 450 seconden); twee delen (even veel minuten, langere klok); de e2e-tests zelf sneller maken, wat buiten dit issue valt (#507).
- **Later:** de beslissingen _Controles: snel bij de commit, volledig in CI_, _De toegankelijkheidscontroles draaien op de gebouwde site, in de bestaande CI-job_ en _CI slaat de controles van de site over bij wijzigingen die ze niet raken_ spreken over één job met stappen.
  Dat zijn nu jobs; de keuzes zelf, wat CI draait en wat het overslaat, zijn gelijk gebleven.
- **Later:** sinds 22 november 2026 draait `main` niet altijd alles: bij een push naar `main` mogen ook lint, typecheck, de tests en de build zijn overgeslagen, als de code al is getoetst door zijn pull request (uitvoer `tested`).
  De afsluitende controle accepteert dat alleen als die uitvoer het zegt; zie _CI op `main` slaat controles over die de pull request al deed_.
- **Later:** sinds 20 december 2026 draaien de tests in vier delen en de e2e-tests van `chromium` in vijf; zie _CI draait de tests in vier delen en de e2e-tests in vijf_.

## CI draait de tests in vier delen en de e2e-tests in vijf

- **Datum:** 20 december 2026
- **Besluit:** _Migrate, seed and test_ is vier delen naast elkaar, elk met een eigen MariaDB: de site, `@fansite/db`, de importer en de rest.
  De rest is elk ander pakket met een script `test` en de tests in de hoofdmap, dus een nieuw pakket valt niet buiten CI.
  De migraties en de seed op een lege database draaien in het deel van `@fansite/db`.
  De e2e-tests van `chromium` gaan van drie naar vijf delen; het deel dat artikelen schrijft, houdt zijn eigen database en de rooktest.
  `pnpm test` op je eigen computer draait nog alles.
- **Een deel zonder tests faalt:** `scripts/ci-test.js` start elk pakket en telt de geslaagde tests in de uitvoer van Vitest en `node --test`.
  Een opdracht zonder geslaagde test faalt, want `pnpm --filter` zonder treffer en `node --test` zonder bestand eindigen met exitcode 0.
- **Gemeten (20 december 2026, volledige runs, in seconden):** de klok van de eerste tot de laatste job, en de som van de seconden van alle jobs.

  | Indeling                                              | Klok, mediaan     | Som, mediaan         |
  | ----------------------------------------------------- | ----------------- | -------------------- |
  | Eén testjob, e2e in drie delen (7 runs van PR's)      | 791 (614 tot 949) | 2470 (2171 tot 2578) |
  | Vier testdelen, e2e in vijf delen (3 handmatige runs) | 409 (399 tot 418) | 2573 (2394 tot 2741) |

  Dezelfde tests draaien: 1585 e2e-tests voor en na, en 18.398 tests in de testdelen tegen 18.392 ervoor.
  Die zes erbij zijn de tests van `scripts/ci-test.js`.
  De klok is 48% korter en de som 4% hoger.
  Het deel van de site is nu het langste testdeel (254 tot 371 seconden); het verder splitsen viel buiten dit issue.
  De runs: voor [50637333382](https://github.com/VincentSmedinga/sc-heerenveen-fansite/actions/runs/50637333382), [50632584977](https://github.com/VincentSmedinga/sc-heerenveen-fansite/actions/runs/50632584977), [50627088130](https://github.com/VincentSmedinga/sc-heerenveen-fansite/actions/runs/50627088130), [50614903306](https://github.com/VincentSmedinga/sc-heerenveen-fansite/actions/runs/50614903306), [50559930944](https://github.com/VincentSmedinga/sc-heerenveen-fansite/actions/runs/50559930944), [50559478545](https://github.com/VincentSmedinga/sc-heerenveen-fansite/actions/runs/50559478545) en [50555490559](https://github.com/VincentSmedinga/sc-heerenveen-fansite/actions/runs/50555490559); na [50645423117](https://github.com/VincentSmedinga/sc-heerenveen-fansite/actions/runs/50645423117), [50645425701](https://github.com/VincentSmedinga/sc-heerenveen-fansite/actions/runs/50645425701) en [50645428297](https://github.com/VincentSmedinga/sc-heerenveen-fansite/actions/runs/50645428297).

- **Waarom:** de projecteigenaar wacht op de klok, niet op de minuten.
  Beide ketens moeten korter, want de langste bepaalt de run.
- **Alternatieven:** alleen de tests of alleen de e2e-tests splitsen (dan bepaalt de andere keten de tijd); meer processen per runner (hielp in een eerdere meting weinig).

## Elke werkmap heeft een eigen database en eigen poorten

- **Datum:** 1 november 2026
- **Besluit:** elke worktree krijgt een eigen database op de gedeelde MariaDB en een eigen blok poorten, afgeleid van de naam van de map.
  De database heet `fansite_<naam van de map>`, in kleine letters, cijfers en onderstrepingstekens.
  Het blok heeft zes poorten: de site, Storybook, de rooktest, de site van de toegankelijkheidscontroles, diezelfde site zonder database en de nepmailserver.
  Elke werkmap heeft een eigen blok van acht poorten tussen 24000 en 27999.
  Hetzelfde geldt voor de tests: hun tijdelijke databases heten `fansite_test_<naam van de map>_<hex>`, en die van de rooktest `fansite_smoke_<naam van de map>_<hex>`.
  Een gewone checkout, een map die geen worktree is en CI houden 3000, 6006, 3123, 3124, 3125, 2525 en `fansite`.
  Een variabele die je zelf zet, wint van de afgeleide waarde, en een databasenaam anders dan `fansite` in `DATABASE_URL` blijft zoals hij is.
  `WORKTREE_NAME` in de omgeving kiest een andere naam; een lege waarde zet het uit.
- **Hoe:** `scripts/worktree-env.js` rekent de waarden uit en start de opdracht ermee.
  De scripts `dev`, `storybook`, `smoke`, `test:a11y` en `test` van de site, het designsysteem, `@fansite/db` en de importer lopen erdoor.
  `--database` maakt de database de eerste keer aan en draait de migraties, en `--seed` zet er ook de seed in; `pnpm dev` doet dat, en `pnpm test:a11y` niet, want CI seedt voor die controles ook niets.
  `pnpm worktree:db:drop` haalt hem weg, en alleen een naam die met `fansite_` begint.
  Is een poort uit het blok bezet, dan stopt de opdracht met een melding die de poort en de worktree noemt, en kiest hij niet stilletjes een andere.
  De poorten hangen af van de naam van de map: twee mappen kunnen toevallig hetzelfde blok krijgen (zo'n 0,2 procent per paar).
  De melding zegt dan welke poort bezet is, en `SITE_PORT` en de andere variabelen zetten een andere.
- **Waarom:** sessies die naast elkaar werken, botsten op wat ze delen.
  De tests van `packages/db` faalden als twee sessies ze tegelijk draaiden, `pnpm test:a11y` faalde op de poort van de nepmailserver die een andere sessie vasthield, en Storybook, de site en de e2e-tests hebben vaste poorten.
  De lokale database `fansite` heeft bovendien de echte import, en liet daardoor e2e-tests falen die een lege database verwachten.
  Een naam uit de map is stabiel: dezelfde map geeft elke keer dezelfde waarden, zodat je ze kunt onthouden en een draaiende server terugvindt.
- **Let op:** de projecteigenaar besloot op 31 oktober 2026 ook dat er hoogstens twee Builders tegelijk werken.
  De laptop liep warm (belasting boven de 20 bij vijf sessies, plus de Docker-VM), en eigen poorten maken sessies niet zuiniger.
  Dat is het werk van de Coordinator en geen onderdeel van deze beslissing.
  De MCP-server van Storybook in `.mcp.json` blijft op poort 6006: die is van de checkout met de standaardpoorten.
  De Storybook van een worktree draait op zijn eigen poort, en `pnpm worktree:env` zegt welke.
  De database `fansite` en de databases die sessies al met de hand maakten, blijven ongemoeid.
- **Alternatieven:** een eigen MariaDB-server per werkmap; dat scheidt alles, maar kost een Docker-container en geheugen per sessie, op een computer die al warm loopt.
  Of een vaste lijst van werkmappen met nummers; dat botst niet, maar elke nieuwe werkmap moet erin, en dat vergeet een agent.
  Of de poort laten kiezen door het systeem (poort 0); dan weet niemand welke poort een server heeft, en `.mcp.json` en de afspraken in `AGENTS.md` kunnen er niet naar verwijzen.
  Of niets doen en sessies laten wachten; dat is wat misging.
- **Later:** een eigen server per werkmap, als de botsingen blijven; of de poorten laten kiezen door een bestand in de werkmap als twee namen vaak hetzelfde blok krijgen.
- **Later:** sinds 10 november 2026 weigert het script een werkmap die op `fansite_acc` zou uitkomen: die database heeft de kopie van acceptatie; zie _De kopie heet `fansite_acc`, en geen werkmap mag die naam krijgen_ in `hosting-en-data.md`.
- **Later:** zie _De Coördinator plant Builders op de belasting van de computer_ (22 november 2026): de grens van twee Builders is vervangen door een regel op de belasting.

## De zware controles delen de machine

- **Datum:** 1 november 2026
- **Besluit:** de zware controles gebruiken een vast, laag aantal processen en lopen om beurten, over alle worktrees heen.
  Het aantal processen is lokaal twee, in de configuratie en niet in een omgevingsvariabele:
  - `workers` in `apps/site/playwright.config.ts`;
  - `maxWorkers` in de zes `vitest.config.ts`-bestanden (de site, het designsysteem, de MCP-server, `@fansite/db`, de importer en `@fansite/shared`);
  - `--workspace-concurrency=2` voor `pnpm build` en `pnpm test` in de hoofdmap;
  - `--concurrent 2` voor `lint-staged` in `.husky/pre-commit`.

  In CI slaan de runs het slot over en houden Vitest en Playwright hun standaard aantal processen, want een runner heeft één taak: de caps van de configuraties gelden alleen als `CI` niet gezet is.
  `--workspace-concurrency=2` in `package.json` en de time-out van 30 seconden gelden ook in CI; de job _Migrate, seed and test_ duurde met deze wijziging ongeveer 2 minuten 40 tegen 2 minuten 46 op `main`, dus CI werd er niet trager van.
  `pnpm build`, `pnpm test:a11y`, `pnpm test:stories` en de Storybook-build nemen eerst een slot per computer (`scripts/heavy-lock.js`), een map in de temp-map van de gebruiker.
  Wie het slot niet krijgt, meldt wie het heeft en wacht.
  Een slot dat langer dan 30 minuten vastzit of waarvan het proces weg is, neemt de volgende over.
  Wacht een run langer dan 30 minuten, dan draait hij zonder slot.
  De time-out van de tests van `@fansite/db`, de importer en de site is 30 seconden, in plaats van de 5 van Vitest.

- **Reviewer:** de Reviewer draait de zware controles niet meer zelf.
  Hij draait `pnpm lint`, `pnpm typecheck` en de tests van de pakketten die de pull request raakt, en neemt `pnpm build`, `pnpm test:a11y`, `pnpm test:stories` en de build van Storybook over uit CI, vlak voordat hij zijn verslag schrijft.
  Heeft CI een controle overgeslagen die de wijziging wel kan raken, dan draait hij die zelf.
  De hook van de Reviewer laat daarvoor ook `gh run list` en `gh run view` door.
- **Waarom:** twee Builders en een Reviewer brachten de computer van de projecteigenaar (10 kernen) op een belasting van 15,9, en de tests van `packages/db` liepen dan op de time-out van 5 seconden.
  De eigen database en poorten per worktree (zie _Elke werkmap heeft een eigen database en eigen poorten_) haalden de botsingen weg, maar verdelen de processor niet.
  Elke zware controle nam een proces per kern, `pnpm -r` draaide er vier naast elkaar, en dezelfde controles liepen per pull request drie keer: bij de Builder, bij de Reviewer en in CI.
- **Nadeel:** een lokale run van `pnpm test` duurt langer, en een Builder die het slot niet krijgt, wacht.
  Dat kost minder dan een run die op een time-out faalt en opnieuw moet.
- **Alternatieven:** een omgevingsvariabele voor het aantal processen; dat moet iemand onthouden, en de configuratie laat het vanzelf gelden.
  Een snellere computer of een andere CI; dat staat buiten dit issue.
  Minder Builders; het aantal blijft twee.
  Het slot in de repository of in de database; het is een eigenschap van de computer en niet van een worktree, en de tests van de database zijn juist wat hier faalde.
- **Later:** de getallen (twee processen, 30 minuten, 30 seconden) volgen uit een meting op deze computer.
  Is de computer sneller of zijn er meer Builders, dan meten we opnieuw.
- **Later:** sinds 9 november 2026 draait een Builder bij een wijziging die alleen CSS of tokens raakt `pnpm build`, `pnpm test:a11y` en `pnpm test:stories` niet meer zelf (zie _Een wijziging die alleen CSS of tokens raakt, draait lokaal minder_).
- **Later:** sinds 25 november 2026 draait een Builder een zware controle alleen als die het eigen werk toetst of de screenshots levert, en de reviewer draait ook lint, typecheck en tests niet meer zelf (zie _Een Builder test lokaal alleen het eigen werk_ en _De Reviewer neemt de controles uit CI over_).
  Het slot en de grenzen op het aantal processen gelden nog.
- **Later:** sinds 20 december 2026 draait CI `pnpm test` niet meer maar de delen van `scripts/ci-test.js`, dus de grens van twee pakketten tegelijk geldt daar alleen nog voor `pnpm build`; zie _CI draait de tests in vier delen en de e2e-tests in vijf_.

## Issue-formulieren in YAML, met drie soorten en zonder lege issues

- **Datum:** 26 oktober 2026
- **Besluit:** de repository krijgt drie issue-formulieren in YAML, in `.github/ISSUE_TEMPLATE/`: een fout melden, een idee voorstellen en een bron voorstellen.
  Lege issues staan uit.
  Vragen gaan naar het forum.
  Een beveiligingsprobleem moet naar de privé-melding van GitHub, zodra de projecteigenaar "Private vulnerability reporting" aanzet; tot dan verwijst `config.yml` er niet naar.
- **Waarom:** een formulier vraagt wat we nodig hebben en laat verplichte velden niet leeg, wat een Markdown-sjabloon niet doet.
  Een supporter die GitHub niet kent, weet dan wat er verwacht wordt.
  Een lege optie laat de formulieren omzeilen.
- **Alternatieven:** sjablonen in Markdown (eenvoudiger, maar niets is verplicht en ze vullen zich met gedeeltelijke teksten).
  Een lege optie laten staan voor de Coordinator; de Coordinator maakt issues met `gh`, dus daar is geen web-optie voor nodig.

## Zuinig werken is een regel, met harde grenzen

- **Datum:** 2 november 2026
- **Besluit:** zuinig werken met tokens is een regel voor alle agents, met een eigen hoofdstuk in `AGENTS.md` (_Working efficiently_), een tabel met grenzen en een overzicht van de werkstroom.
  De grenzen: hooguit twee Builders tegelijk (een Builder telt mee terwijl hij bouwt of zijn Reviewer draait), twee reviewrondes per pull request, een nieuwe Coordinator-sessie bij ongeveer 300.000 tokens of na een reeks samenvoegingen, hooguit vier vragen per ronde bij het specificeren (de Coordinator één ronde, een Specifier twee), één bericht per gebeurtenis die om een besluit vraagt, Fable alleen waar `AGENTS.md` het noemt, en een tempo van ongeveer 14% van het weekplafond per dag (boven de 20%: één Builder en de rij wacht).
  Controles draaien op de voorgrond en één keer, zonder achtergrondmonitors, en een briefing is kort.
- **Waarom:** op 2 november 2026 waarschuwde de pagina met het gebruik dat het weekplafond donderdag op zou zijn, twee dagen voor de reset.
  Elke beurt van een sessie leest de hele context opnieuw, en elk bericht van een andere sessie start een beurt.
  Een Coordinator-sessie van zo'n 470.000 tokens, meldingen over niets ("een late regel van een monitor") en drie of vier Builders tegelijk maakten dat duur.
- **Alternatieven:** het bij richtlijnen houden zonder cijfers (een wachtrij of een vrije plek was elke keer een reden om ze te passeren).
  Een vast aantal Builders van één (te langzaam voor de week).
  Een Coordinator-sessie per dag (een natuurlijk breekpunt is beter dan een kloktijd).
- **Later:** zie _Elk nieuw issue start meteen een Specifier, die zichzelf archiveert_ (2 november 2026): de grens voor het specificeren is hooguit twee rondes, in de sessie van de Specifier.
- **Later:** zie _De Coördinator plant Builders op de belasting van de computer_ (22 november 2026): de grens van twee Builders tegelijk is vervangen door een regel op de belasting, met hoogstens vier.
- **Herzien:** als de grenzen te strak blijken voor de snelheid die we willen, of als het plafond niet meer knelt.
- **Later:** zie _De regels van het project blijven openbaar, de rollen komen uit de plugin `roles`_ (29 november 2026): de regels voor zuinig werken en de grenzen staan nu in de plugin, en het hoofdstuk _Working efficiently_ is uit `AGENTS.md`; de regel op de belasting blijft in _Builders on the load_.

## Een Specifier voor een lang gesprek, en de Action List voor de status

- **Datum:** 2 november 2026
- **Besluit:** een gesprek over één issue dat meer dan één ronde vraagt, gaat naar een Specifier: een sessie die het issue specificeert met de projecteigenaar en dan eindigt.
  De Coordinator blijft dun (het bord, sessies starten, de status en wat op een samenvoeging volgt) en houdt de Action List bij: een privépagina met wat op de eigenaar wacht, wat gebouwd wordt en wat in de rij staat, in plaats van statusberichten in de chat.
- **Waarom:** een lang gesprek in de sessie van de Coordinator wordt bij elke volgende beurt in zijn volle omvang meegedragen.
  De projecteigenaar wil in de chat van de Coordinator alleen besluiten en vragen, en een rij op een pagina bijwerken kost veel minder dan een bericht.
- **Alternatieven:** geneste, kortlevende Coordinators (elk laadt dezelfde context opnieuw en het geeft meer sessies om bij te houden).
  Een aparte sessie voor projectbeheer of een persoonlijke assistent (die heeft dezelfde gegevens nodig, dus elke bijwerking wekt hem ook).
  Alles in de sessie van de Coordinator laten (de situatie van vandaag).
- **Later:** dit herziet het deel over de Coordinator in _Een model per rol_: de Specifier krijgt Sonnet, of een sterker model bij veel oordeel, en de Coordinator start een verse sessie bij ongeveer 300.000 tokens en niet per taak.
- **Later:** zie _Elk nieuw issue start meteen een Specifier, die zichzelf archiveert_ (2 november 2026): het gaat nu om elk nieuw issue en niet alleen om een gesprek van meer dan één ronde.
- **Herzien:** als de Specifier in de praktijk te veel van de Coordinator vraagt om over te dragen.
- **Later:** zie _De regels van het project blijven openbaar, de rollen komen uit de plugin `roles`_ (29 november 2026): de Specifier heet nu Analyst en komt uit de plugin; de Action List blijft.

## Elk nieuw issue start meteen een Specifier, die zichzelf archiveert

- **Datum:** 2 november 2026
- **Besluit:** vraagt de projecteigenaar om een nieuw issue, of om een bestaand issue uit te werken, dan start de Coordinator meteen een Specifier in een eigen sessie, zonder keuzekaart.
  De Specifier maakt het issue aan, zet het op het bord als "Te doen", werkt het uit in hooguit twee rondes en archiveert zichzelf als het issue is goedgekeurd en er niets meer openstaat.
  De app meldt de Coordinator dat de beurt van de Specifier is afgelopen, en die werkt de Action List bij.
  De Coordinator schrijft alleen zelf een issue als de projecteigenaar zegt dat hij het gewoon moet opschrijven.
- **Waarom:** de projecteigenaar vroeg erom op 2 november 2026.
  Een issue schrijven vraagt code en beslissingen lezen, en die context draagt de Coordinator daarna bij elke beurt mee.
  Een sessie die klaar is, kost alleen nog ruimte in de lijst, dus ze archiveert zichzelf.
- **Nadeel:** elk issue kost een verse sessie die de regels van het project één keer leest.
- **Alternatieven:** de Coordinator specificeert een klein issue zelf in één ronde (de werkwijze van eerder die dag; ook een klein issue vult zijn context).
  De Coordinator archiveert de sessie van een Specifier (een extra beurt voor elk issue).
  Een app-instelling voor archiveren (die bestaat alleen voor een gesloten pull request en voor inactiviteit, en een Specifier heeft geen pull request).
- **Later:** dit herziet het besluit over de ronden in _Zuinig werken is een regel, met harde grenzen_ (één ronde voor de Coordinator, twee voor een Specifier): alleen een Specifier specificeert nog, in hooguit twee rondes.
  Het herziet ook _Een Specifier voor een lang gesprek, en de Action List voor de status_: elk nieuw issue gaat naar een Specifier, niet alleen een lang gesprek.
- **Later:** zie _De regels van het project blijven openbaar, de rollen komen uit de plugin `roles`_ (29 november 2026): de Specifier heet nu Analyst, met dezelfde regels, uit de plugin.

## De beslissingen staan in een map met een bestand per onderdeel

- **Datum:** 2 november 2026
- **Besluit:** `docs/beslissingen.md` wordt de map `docs/beslissingen/` met een `index.md` en een bestand per onderdeel (`project.md`, `werkwijze.md`, `hosting-en-data.md`, `werkruimte.md`, `designsysteem.md`, `site.md`, `importer.md` en `redactie.md`).
  De tekst van de beslissingen blijft gelijk; de koppen worden één niveau hoger.
- **Waarom:** een agent leest nu een bestand van bijna 10.000 regels (ongeveer 1 MB) om één beslissing te vinden, en elke Builder, Reviewer en Specifier doet dat.
  De map laat hen één onderdeel openen.
  De bestanden blijven in `docs/`: onderdelen sluiten niet aan op packages, beslissingen gaan over meer dan één package, en een pull request die alleen `docs/` wijzigt slaat de zware controles van CI over en heeft geen Reviewer nodig.
- **Alternatieven:** de beslissingen inkorten (verworpen: de regels _Later_ en de alternatieven zijn het punt); een bestand per package in de packages zelf (verworpen: beslissingen gaan over meer dan één package); alle titels in de index zetten (verworpen: ongeveer 25 KB extra voor elke lezer, en een lijst om bij te houden); de bestandsnaam in elke verwijzing tussen bestanden zetten (verworpen: ongeveer 160 regels veranderen, en een beslissing die verhuist breekt de verwijzing); een blijvende test voor titels en verwijzingen (verworpen: onderhoud voor weinig winst, en eerst moet de dubbele titel opgelost worden).

## We meten zelf, elke dag, met een vast budget voor wat kan en een melding voor tijd

- **Datum:** 7 november 2026
- **Besluit:** de workflow `.github/workflows/lighthouse.yml` meet elke dag en op verzoek de zes pagina's van de nulmeting (#798) op mobiel en bureaublad, met de Lighthouse-CLI en de mediaan van drie runs (#803).
  - **Eén bestand:** `.github/lighthouse.json` heeft het adres (acceptatie tot productie er is, #33), de versie van de CLI, de pagina's en de budgetten.
    Een ander adres is één regel.
  - **Zonder dependency:** de CLI komt met `npx` op een exacte versie, de acties staan vast op een commit-SHA, de rechten zijn `contents: read` en `actions: read`, en de workflow heeft geen geheim.
    `scripts/lighthouse.js` doet het werk en heeft tests.
  - **Vaste controles laten de run falen:** nul verzoeken naar derden, toegankelijkheid 100, best practices 100, en gewicht, JavaScript en lettertypes per pagina niet meer dan de nulmeting plus 5%.
    De nulmeting is die van `docs/prestaties.md`, dus 151,8 KiB JavaScript op de homepage en niet de 106 KiB uit de tekst van #802.
    Een pagina zonder basiswaarde laat de run falen.
  - **Tijdcontroles melden alleen:** prestaties, LCP, TBT, CLS en TTFB melden tot de eigenaar `enforce` zet, op zijn vroegst op 23 november 2026 (`decideOn`, twee weken na de eerste run; zie **Later:** hieronder).
    Dan wordt elk budget de slechtste waarde van die weken plus ongeveer 10%, met als doel 1 tot 5 foute runs per maand.
    De voorlopige waarden in het bestand zijn de nulmeting plus een ruime marge.
    Na elke verbetering uit deze mijlpaal gaat het budget omlaag, in dezelfde pull request.
  - **De samenvatting en de rapporten:** de samenvatting van de run toont de pagina's met de laatste zeven runs ernaast.
    Die komen uit `lighthouse-metrics`, een klein bestand dat elke run als artifact achterlaat, 30 dagen, naast de JSON-rapporten.
  - **De bezoeken tellen niet mee:** de nagebootste browsers van Lighthouse 13 hebben geen "Lighthouse" meer in hun tekst, dus `notVisitors` in `apps/site/src/visits.ts` houdt ze niet tegen.
    De runs sturen `DNT: 1` mee, dat `visitOf` al respecteert, en een test legt dat vast.
    Wijzigt een nieuwe versie dat, dan staat het in die test.
- **Waarom:** een runner meet elke keer anders, dus een vaste grens voor tijd geeft vals alarm.
  Het gewicht en het aantal verzoeken naar derden zijn precies, dus die falen meteen.
  Zelf draaien kost niets en geeft geen gegevens aan een dienst.
- **Alternatieven:** een dienst als SpeedCurve of Calibre (kosten en een derde partij); Lighthouse CI met een eigen server (te veel beheer voor deze site); alle controles meteen laten falen (te veel vals alarm); de runs herkenbaar maken met een eigen browsertekst in plaats van `DNT: 1` (verandert de meting, en de pagina's zien dan een andere browser dan Lighthouse zelf meet).
- **Later:** op 22 november 2026 is het budget voor de LCP op mobiel gebleven op 1100 ms en blijft `enforce` uit, en de beslissing schuift van 23 november naar 7 december 2026 (`decideOn`).
  De LCP op mobiel is 1031 tot 1234 ms (mediaan van de laatste zeven geldige runs), en een budget dat naar de meting wordt verhoogd houdt de vertraging vast.
  Het alternatief was het budget verhogen tot ongeveer 1350 ms en `enforce` aanzetten; dat is verworpen, omdat de eigenaar eerst de pagina wil verbeteren.
  De gewichten in `fixed.baselineKiB` zijn dezelfde dag ververst met de mediaan van die runs, plus 18,7 KiB lettertypes op elke pagina, omdat een teken uit het latin-ext-bereik dat lettertype op elke pagina kan laden en de controle anders op zo'n dag faalt (zie _Waar de LCP op mobiel vandaan komt_ in `docs/prestaties.md`).
- **Later:** zie _Een run met de wachtpagina is rood en bewaart niets_ (29 november 2026): zo'n run toetst geen budgetten en bewaart geen rapporten en geen `lighthouse-metrics`.
  Voor elke andere run blijft deze beslissing gelden.
- **Later:** zie _De grenzen op grootte gaan naar de maten van nu, met dezelfde marge van 5%_ en _Een run die rood is om een grootte, lossen we binnen een week op_ (16 december 2026): de basiswaarden komen niet meer uit de nulmeting, en een rode run om een grootte heeft een termijn.
  De controles zelf en de marge van 5% blijven gelden.
- **Later:** sinds 22 december 2026 telt de site niet meer zelf (zie _De site telt zelf geen bezoeken meer_ in `redactie.md`): de bezoeken van de runs hoeven niet meer uit een teller te blijven; de kop `DNT: 1` blijft staan.

## De Coördinator coördineert alleen en zet werk strikt door naar een eigen sessie

- **Datum:** 8 november 2026
- **Besluit:** de Coördinator doet zelf alleen het bord, de issues en de Action List, statusberichten, sessies starten, samenvoegen op "klaar", opruimen en releasenotities schrijven na goedkeuring.
  Al het andere krijgt een eigen sessie, ook een vraag die onderzoek kost, een kleine wijziging, een issue schrijven, een controle en een pull request met releasenotities.
  Dat is een Specifier, een Builder, een Reviewer of een sessie voor onderzoek.
  Alleen als de projecteigenaar zegt dat hij het gewoon zelf moet doen, doet de Coördinator het zelf.
- **Waarom:** elke beurt in zijn sessie draagt de hele context mee (zie _Zuinig werken is een regel, met harde grenzen_), en een lange Coördinatorsessie maakt alles duurder.
- **Alternatieven:** een grens in regels of tokens (verworpen: lastiger na te gaan dan "kost het werk, dan krijgt het een sessie").
- **Later:** dit herziet het besluit _Elk nieuw issue start meteen een Specifier, die zichzelf archiveert_ niet; dat blijft gelden en is hier een voorbeeld van.
- **Later:** zie _De Operator start imports en de release-pull request zelf_ (29 november 2026): de releasenotities schrijft nu de Operator.

## De Coördinator is de enige bron van de stand

- **Datum:** 8 november 2026
- **Besluit:** de projecteigenaar moet via de Coördinator, dus via de Action List en een korte status, van alles op de hoogte kunnen zijn: wat er bouwt, wat op hem wacht en wat er is samengevoegd.
  De Coördinator vraagt sessies niet om tussenstanden.
  Hij zorgt dat elke gebeurtenis die ertoe doet bij hem terechtkomt (een bericht van een sessie, een samengevoegde pull request) en op de Action List staat.
- **Waarom:** de projecteigenaar kan de sessies zien en erin praten, maar hij hoeft ze niet af te lopen.
- **Alternatieven:** sessies om tussenstanden vragen (verworpen: elk bericht start een beurt, zie _Zuinig werken is een regel, met harde grenzen_).
- **Later:** dit sluit aan op _Een Specifier voor een lang gesprek, en de Action List voor de status_; de Action List blijft de plek.

## De overdracht aan een opvolger heeft vaste stappen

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

## De Action List verschijnt vanzelf en de rijen volgen de sessies

- **Datum:** 8 november 2026
- **Besluit:** een nieuwe Coördinator toont de Action List aan het begin van zijn sessie in een paneel naast het gesprek, zonder dat de projecteigenaar erom vraagt.
  Omdat de Artifacts-pane alleen pagina's toont die de sessie zelf publiceerde, leest hij de live pagina en publiceert hij die opnieuw, zonder inhoudelijke wijziging en zonder de rijen aan te raken.
  Werkt dat niet, dan opent hij het adres met `preview_start` in de ingebouwde browser (de projecteigenaar logt eenmalig in bij claude.ai).
  Werkt ook dat niet, dan geeft hij het adres één keer in de chat.
  Het adres staat in de geheugennotitie `action-list`, niet in de repository, want die is openbaar.
- **Besluit:** de Coördinator laat de rijen de sessies volgen.
  Bij het begin van een sessie vergelijkt hij alle rijen met `list_sessions` (`linked: true`) en GitHub.
  Daarna past hij de rij van een sessie aan met één kleine schrijfactie wanneer die begint, van staat verandert of eindigt.
- **Waarom:** de projecteigenaar wil de status zien zonder erom te vragen.
  De pagina kan sessies zelf niet lezen, dus de rijen kloppen alleen als de Coördinator ze bijhoudt.
- **Alternatieven:** alleen op verzoek tonen (de projecteigenaar moet erom denken); het adres in de repository zetten (verworpen: de repository is openbaar); direct de browser gebruiken (werkt altijd, maar vraagt eenmalig om in te loggen); een script dat sessies naar rijen overzet (nieuw gereedschap, past niet bij "houd het licht").
- **Later:** dit vult _Een Specifier voor een lang gesprek, en de Action List voor de status_ en _De Coördinator is de enige bron van de stand_ aan.
- **Later:** zie _De regels van het project blijven openbaar, de rollen komen uit de plugin `roles`_ (29 november 2026): de stappen om de pagina te tonen staan in het geheugen van de Coördinator, niet meer in een skill.

## Een wijziging die alleen CSS of tokens raakt, draait lokaal minder

- **Datum:** 9 november 2026
- **Besluit:** raakt een wijziging alleen CSS of designtokens, dus geen TypeScript, markup, paginatekst of logregel, dan draait de Builder lokaal `pnpm lint`, `pnpm typecheck`, `pnpm test` en `pnpm --filter design-system build-storybook`.
  `pnpm build`, `pnpm test:a11y` en `pnpm test:stories` laat hij aan CI.
  Elke andere wijziging houdt de hele keten.
  Voor de Reviewer verandert niets: die neemt de zware controles al uit CI over.
- **Waarom:** CI draait dezelfde zware controles toch, in parallelle jobs.
  Lokaal wachten ze op één slot dat alle worktrees delen: twee Builders op tokenwijzigingen (#957 en #958) wachtten elk 15 tot 25 minuten.
  De Storybook-build blijft lokaal, want de screenshots komen eruit.
- **Nadeel:** een fout die alleen de zware controles zien, komt later boven, via Auto-fix of de Coördinator, en kost dan een extra push.
- **Alternatieven:** de hele keten lokaal houden; dat is trager en geeft dezelfde uitkomst.
  Alle controles aan CI laten; dan mist de Builder de snelle fouten en de screenshots.
- **Later:** dit beperkt _De zware controles delen de machine_ voor deze soort wijziging; de rest van die beslissing geldt nog.
- **Later:** sinds 25 november 2026 vervangt _Een Builder test lokaal alleen het eigen werk_ deze beslissing: die regel geldt voor elke wijziging.

## Een opdracht in een worktree weigert de gedeelde database fansite

- **Datum:** 10 november 2026
- **Besluit:** in een worktree weigeren de opdrachten die naar de database schrijven maar niet door `scripts/worktree-env.js run` lopen, te starten als `DATABASE_URL` uit `.env` de database `fansite` is.
  Het gaat om `pnpm db:migrate`, `db:seed`, `db:restore`, `pnpm import` met zijn varianten, `pnpm --filter site admin` en `test-data`.
  Ze lopen nu door `scripts/worktree-env.js guard`.
  De melding noemt de database van de map en de opdracht die je in plaats daarvan draait: `node scripts/worktree-env.js run --database -- <opdracht>`.
  Een gewone checkout, CI, een map met een lege `WORKTREE_NAME` (de reviewmap), en een `DATABASE_URL` die je zelf in de omgeving zet, houden hun opdracht zoals hij was.
  `pnpm db:pull-acceptance` en `pnpm db:backup` zijn niet bewaakt: de eerste schrijft `fansite_acc`, de tweede leest alleen.
- **Waarom:** op 10 november 2026 draaiden drie Builders zo'n opdracht in een worktree en schreven in de gedeelde database `fansite`: een losse `pnpm db:migrate` en `pnpm --filter site test-data`.
  Een afspraak in `AGENTS.md` bleek twee keer niet genoeg.
  De bewaking kiest zelf geen database en haalt niets weg: ze weigert alleen.
- **Alternatieven:** de afspraak scherper opschrijven; dat hielp niet.
  Die opdrachten stilletjes de database van de map geven; dat is wat de projecteigenaar niet wil, omdat een opdracht dan een andere database raakt dan `.env` zegt.
- **Later:** dit scherpt _Elke werkmap heeft een eigen database en eigen poorten_ aan: daar liepen deze opdrachten bewust niet door het script, en `.env` bleef gelden.
- **Later:** `pnpm clean-up` is de uitzondering op het weigeren: het verwijdert databases `fansite_<naam>` van mappen die weg zijn, ook vanuit een worktree, en raakt `fansite`, `fansite_acc` en `oldsite_fansitedb` nooit aan (zie _Eén opdracht met vaste controles ruimt op, droog tenzij `--yes`_).

## Een Builder en een Reviewer kennen het ontwerp waar ze aan werken

- **Datum:** 11 november 2026
- **Besluit:** de skills zorgen dat het ontwerp bij de Builder en de Reviewer komt (#1135).
  - **`specify`:** komt een issue uit een ontwerp, dan schrijft de Specifier het uiterlijk precies in het issue: de opbouw, de vlakken en kaarten, wat groot of vet is, de volgorde en de indeling op een telefoon en een breed scherm.
    De Reviewer toetst aan de woorden van het issue en ziet het ontwerp nooit, dus wat er niet staat, wordt niet nagekeken.
    Het privécanvas wordt nergens in het issue gelinkt of genoemd.
  - **`weekly-coordination`:** de briefing van een Builder voor werk met een ontwerp noemt het canvas, het bord en de gekozen rij, en zegt dat het ontwerp wint van de woorden van het issue waar het om het uiterlijk gaat.
    Een briefing is niet openbaar, dus daar hoort het canvas; het issue en de pull request noemen het nooit.
    De Builder meldt het meteen als hij het ontwerp niet kan lezen.
  - **`builder-workflow` en `pr-screenshots`:** de Builder leest het ontwerp voordat hij bouwt, maakt schermafbeeldingen die naast het ontwerp te leggen zijn (de maten en de toestand van het bord), en meldt elk verschil met het ontwerp aan de Coördinator.
  - **Drie kleinere regels:** voeg `origin/main` nog één keer samen vlak voordat je de pull request opent, want een conflict houdt CI tegen en bijna elke pull request botste die dag in `docs/beslissingen/`.
    Stop je eigen server met zijn procesnummer, nooit met een opdracht die op naam of pad zoekt, zoals `pkill -f`, want die kan de server van een andere worktree stoppen.
    Verandert een Builder de opmaak na het verslag van de Reviewer, dan loopt de tweede ronde ook over die wijziging.
  - **`AGENTS.md`:** verwijst bij de rollen en bij de schermafbeeldingen naar de skills, zonder de regels te herhalen.
- **Waarom:** op 11 november 2026 bouwde een Builder `KeyFigures` (#1080) uit de woorden van het issue alleen, want het ontwerp stond op een privécanvas dat de briefing niet noemde.
  Het resultaat week zichtbaar af van het ontwerp (de gekozen opbouw had een kaart per getal) en moest opnieuw.
  Dezelfde dag vielen een conflict in `docs/beslissingen/`, een server van een andere worktree die met `pkill -f` werd gestopt en een wijziging van de opmaak na het verslag van de Reviewer op, die een regel in een skill had voorkomen.
- **Alternatieven:** het canvas in het issue linken (het issue is openbaar, en het canvas is privé); de Reviewer het ontwerp laten zien (hij leest de code en de woorden, en zijn verslag moet voor iedereen kloppen met het issue); de regels in `AGENTS.md` herhalen (een skill wijst naar de regels en voegt stappen toe).
- **Later:** zie _De regels van het project blijven openbaar, de rollen komen uit de plugin `roles`_ (29 november 2026): de skills die dit noemt zijn weg, en de plugin heeft dezelfde regels; de regel over de tweede ronde na een wijziging van de opmaak staat in _Reviews_ in `AGENTS.md`.

## Een mislukte Lighthouse-meting krijgt hoogstens twee nieuwe pogingen

- **Datum:** 12 november 2026
- **Besluit:** `scripts/lighthouse.js` probeert een meting die faalt opnieuw, hoogstens twee keer extra (#1174).
  Het script kijkt alleen naar de afsluitstatus van de Lighthouse-CLI, dus elke fout van de CLI telt.
  Komt de fout elke keer terug, dan faalt de run zoals voorheen.
  Het logboek meldt hoe vaak een meting opnieuw is geprobeerd.
- **Waarom:** in vijf van de zes runs tot en met 12 november 2026 faalde één meting met `NO_NAVSTART`, elke keer op een andere pagina, en Lighthouse raadt zelf aan opnieuw te draaien.
  Een run die elke dag rood is door ruis, laat een echte achteruitgang verdwijnen.
- **Alternatieven:** de hele run opnieuw laten draaien; dat kost veel meer machinetijd.
  Fouten van Lighthouse negeren; een echt probleem blijft dan onzichtbaar.
- **Later:** dit vult _We meten zelf, elke dag, met een vast budget voor wat kan en een melding voor tijd_ aan, voor een meting die faalt door een fout van Lighthouse zelf.
- **Later:** zie _Lighthouse herkent de wachtpagina aan de HTML die het zelf kreeg_ (29 november 2026): een meting die de wachtpagina kreeg, of die slaagde zonder HTML te bewaren, krijgt geen nieuwe poging.
  Voor elke andere fout blijft deze beslissing gelden.

## Eén opdracht met vaste controles ruimt op, droog tenzij `--yes`

- **Datum:** 14 november 2026
- **Besluit:** `pnpm clean-up` (`scripts/clean-up.js`) toont zonder vlag wat het verwijdert en wat het houdt, met de reden.
  `--yes` voert het uit en meldt elke verwijdering.
  De skill `/clean-up` draait eerst de lijst, controleert per worktree dat geen levende sessie de map als werkmap heeft, en draait dan `pnpm clean-up --yes`, met `--keep <map>` voor elke map die een sessie gebruikt.
  De beslissingen zitten in functies zonder neveneffecten, met tests zonder echte `gh`, git of database (#1259).
  `weekly-coordination` en `AGENTS.md` verwijzen naar de skill in plaats van de stappen te herhalen.
- **Waarom:** elke Coördinator ruimde op eigen manier op, en een gemiste controle verliest werk: levende Builders raakten drie keer hun map kwijt.
  Een script met vaste regels en tests is dezelfde keer overal hetzelfde.
- **Alternatieven:** de stappen alleen in `weekly-coordination` laten staan; dat blijft handwerk en wordt per sessie anders gedaan.
  Eén opdracht die altijd verwijdert; dat laat de lijst niet eerst zien.
- **Later:** dit vervangt de stappen onder _Clean up_ in `weekly-coordination` en de opruimregel bij de rol van de Coördinator in `AGENTS.md`; het besluit _De Coördinator coördineert alleen en zet werk strikt door naar een eigen sessie_ blijft gelden.
- **Later:** zie _De regels van het project blijven openbaar, de rollen komen uit de plugin `roles`_ (29 november 2026): de skill `/clean-up` en `weekly-coordination` zijn weg.
  De stappen staan nu in de skill `clean-up` van de plugin en in _Clean-up_ onder _Roles_ in `AGENTS.md`; het script en zijn controles blijven.

## Samengevoegd komt uit de pull request, op de kop-SHA

- **Datum:** 14 november 2026
- **Besluit:** een branch geldt als samengevoegd of gesloten via de pull request (`gh`), en alleen als de tip van de branch de kop van die pull request is, of als de tip in `main` zit (gelezen uit `origin/main`).
  Staat er ook een open pull request met dezelfde kop, dan blijft de branch staan.
  Een worktree gaat weg onder dezelfde regel voor zijn HEAD, of als zijn HEAD op `origin` staat.
- **Waarom:** we voegen samen met squash, dus de commits van een branch staan niet in `main`.
  De kop-SHA bewijst dat er na de pull request niets bijkwam.
- **Alternatieven:** `git branch --merged`; dat ziet een squash-merge niet.
  Op de naam van de branch vertrouwen; die kan hergebruikt zijn.

## Een branch zonder pull request blijft staan

- **Datum:** 14 november 2026
- **Besluit:** een lokale branch zonder pull request, en een branch met commits die nergens anders staan, blijft staan en komt in de lijst, tenzij de tip al in `main` zit.
  De projecteigenaar beslist daarover met de hand.
- **Waarom:** zo'n branch kan het enige exemplaar van werk zijn.
- **Alternatieven:** per branch vragen; dat kost elke keer een vraag.

## Remote branches vallen onder dezelfde opdracht

- **Datum:** 14 november 2026
- **Besluit:** dezelfde opdracht verwijdert de remote branch van een samengevoegde of gesloten pull request, onder dezelfde regel als de lokale branch.
  De verwijdering gaat met `--force-with-lease` op de tip die is beoordeeld, dus een branch die intussen verder is gekomen, blijft staan.
- **Waarom:** de Coördinator doet dat nu al in één stap met de lokale branches.
- **Alternatieven:** een aparte vlag `--remote`; dat is iets extra's om te onthouden.

## Elke agent mag `--yes` draaien

- **Datum:** 14 november 2026
- **Besluit:** elke agent mag `/clean-up` met `--yes` draaien zonder eerst te vragen.
  De vaste controles en de controle op levende sessies zijn de bescherming.
- **Waarom:** opruimen doet de Coördinator nu al zonder te vragen, en een snelkoppeling waar je eerst voor moet vragen is geen snelkoppeling.
- **Alternatieven:** alleen de Coördinator of de projecteigenaar; dat haalt het nut weg.
- **Later:** zie _De regels van het project blijven openbaar, de rollen komen uit de plugin `roles`_ (29 november 2026): het gaat nu om `pnpm clean-up --yes`, want de skill `/clean-up` is weg; elke agent mag het nog steeds zonder te vragen.

## Een database gaat weg als zijn worktree-map weg is

- **Datum:** 14 november 2026
- **Besluit:** de database `fansite_<mapnaam>` gaat weg als er geen worktree-map met die naam bestaat.
  `fansite`, `fansite_acc` en `oldsite_fansitedb` blijven altijd staan.
  Een database die een test of de rooktest voor één run maakte (`fansite_test_…_<hex>`, `fansite_smoke_…_<hex>`) hoort bij geen map: die gaat pas weg als geen tabel erin de laatste twee uur is gewijzigd, en blijft staan als de leeftijd onbekend is, zodat een draaiende test niet zijn database verliest.
- **Waarom:** de naam van de database volgt de mapnaam (`scripts/worktree-env.js`), dus zonder map heeft niemand de database nog nodig.
  Op een computer stonden ruim honderd van die testdatabases over.
- **Alternatieven:** ze op leeftijd verwijderen; dat raakt een database van een map die nog bestaat.

## CI op `main` slaat controles over die de pull request al deed

- **Datum:** 22 november 2026
- **Besluit:** de run op `main` vergelijkt de boom van de squash-commit met de boom van de head-commit van de pull request, en slaat lint, typecheck, de build, de tests, de stories en de controles van de site over als die gelijk zijn en de check _Lint, typecheck, test and build_ van die head-commit groen was.
  `scripts/ci-changes.js` beslist, in de functie `decideTested`, en zet de uitvoer `tested`.
  Het log noemt in een regel de pull request en de twee bomen.
  Overslaan mag alleen als alles klopt:
  - het is een push, geen handmatige run en geen pull request;
  - de commit heeft precies één pull request, in `main` samengevoegd, en de squash-commit is deze commit;
  - de bomen zijn gelijk;
  - de check van GitHub Actions op de head-commit is geslaagd.

  Elke twijfel draait alles: geen of meer dan één pull request, een ontbrekende of rode check, een fout van de API, een onbekend pad.
  `scripts/ci-gate.js` laat lint, typecheck, de build en de tests overgeslagen zijn als `tested` waar is, en blijft rood als ze zonder die uitvoer zijn overgeslagen.
  De job _Decide which checks to run_ krijgt alleen `checks: read`, `contents: read` en `pull-requests: read`; de rest van de workflow houdt `contents: read`.

- **Waarom:** bij pull request 1564 (squash-commit `f042e362`) liep de branch gelijk met `main`, dus de commit had precies de boom die de pull request had getoetst.
  Toch draaiden alle controles opnieuw en vonden niets; alleen de twee deploys waren nieuw.
  Een run op `main` duurt ongeveer 11 minuten en neemt de machinetijd van een volledige run.
  Een gelijke boom betekent dat de code die op `main` komt dezelfde is als de getoetste.
  Verschilt de boom, dan is er iets nieuws en draait alles, zoals de regels voor `main` het nodig maken: ze eisen geen actuele branch.
  Eén zeldzaam geval glipt erdoor: een latere commit op `main` die terugdraait waarmee de pull request was samengevoegd, maakt de bomen gelijk terwijl de run een andere samenvoeging toetste.
- **Handmatige run en deploys:** een handmatige run draait altijd alles, en het label `volledige controle` geldt alleen voor pull requests.
  De deploys naar acceptatie (`acceptance.yml`) en naar ds.heerenveen.org (`storybook.yml`) zijn aparte workflows die zelf bouwen en toetsen wat ze uitleveren, en ze zijn niet gewijzigd.
- **Alternatieven:** verplichte actuele branches in de regels voor `main`, wat per samenvoeging een rebase en een nieuwe run kost zodra een andere pull request eerder klaar was.
  Een geplande nachtelijke run als vangnet, die machinetijd kost voor een gat dat we niet hebben gezien.
  Het artifact van de pull request hergebruiken in de deploys; dat vraagt een download tussen workflows in een gevoelige deploy en is nog steeds fout als de bomen verschillen.

## De Coördinator plant Builders op de belasting van de computer

- **Datum:** 22 november 2026
- **Besluit:** het vaste aantal van twee Builders tegelijk wordt een regel op de belasting van de computer, met hoogstens vier Builders aan het werk (`AGENTS.md`, _Planning Builders on the load_).
  De Coördinator leest `uptime` voordat hij nog een Builder start, start hem als de belasting over 5 minuten onder 6 ligt en wacht bij 8 of hoger.
  De getallen gelden voor de computer met 10 kernen.
  Een Builder telt alleen zwaar terwijl hij controles draait, en de Coördinator brieft een volgende Builder pas als de vorige aan zijn controles is begonnen of zijn pull request heeft geopend.
  Afhankelijkheden en gedeelde bestanden beslissen eerst, er is één migratie tegelijk onderweg, de zware controles delen één slot, en het tempo van het weekgebruik gaat voor.
- **Waarom:** op 22 november 2026 is 261 minuten lang elke minuut gemeten terwijl een tot vier Builders tien issues bouwden.
  Het vrije geheugen bleef tussen 49% en 67%, en lezen en schrijven belasten de computer niet.
  Zonder Builder in de controles was de belasting gemiddeld 4,1, met één worktree in de controles 5,8, met twee 7,1 en met drie 7,4 (hoogste waarde 14,4).
  Vier tegelijk kwam twee minuten voor, met gemiddeld 10,1.
  De belasting was 54 minuten 8 of hoger en 10 minuten 10 of hoger, bijna altijd met twee of meer worktrees in de controles.
  Wat de run ophield was niet de computer, maar de afhankelijkheden tussen issues, één migratie tegelijk en het ene bestand met beslissingen waarin elke pull request een blok toevoegt.
- **Alternatieven:** twee Builders houden (laat de computer vaak half leeg terwijl de rij wacht); een hoger vast getal (een vast getal houdt geen rekening met wat een Builder net doet).
- **Let op:** de grens van vier is voorlopig, want vier tegelijk is maar twee minuten gemeten.
  Na de volgende mijlpaal kijken we opnieuw, met metingen die Vitest, de build en de browser apart tellen.
- **Later:** zie _De regels van het project blijven openbaar, de rollen komen uit de plugin `roles`_ (29 november 2026): de paragraaf in `AGENTS.md` heet nu _Builders on the load_; de regel blijft.
- **Later:** zie _Een afhankelijk issue start op de branch van het eerste_ (20 december 2026): een issue dat op een ander wacht, kan al starten zodra de eerste pull request open is.

## De antwoordtijd van de host meten we met een script van buiten, en we veranderen niets aan de site

- **Datum:** 23 november 2026
- **Besluit:** `scripts/response-time.js` splitst de antwoordtijd van de host van buiten in DNS, TCP, TLS en wachten, koud en warm, en vergelijkt de pagina's met het kleine bestand `/theme.js` (#1594).
  Het verschil is de tijd die de site aan het maken van een pagina besteedt: 7 tot 16 ms op acceptatie op 23 november 2026.
  Omdat geen post van ons groter is, doet deze pull request geen verandering aan de site, aan een header of aan het logboek.
- **Waarom:** de proxy van Next.js draait voor de pagina en kan de tijd van de pagina niet meten, en een tijd in een header of het logboek zou pas na een merge en een deploy op acceptatie te lezen zijn.
  Een script van buiten werkt meteen, kost de site niets en heeft geen toegang tot de host nodig.
  De 156 tot 266 ms eerste byte op de runner van GitHub zijn dan niet van de site.
- **Alternatieven:** een `Server-Timing`-header of een logregel per verzoek (verworpen: de pagina's zijn al snel, en de kosten gaan voor de baten uit); een cache met `s-maxage` voor pagina's (verworpen: er is geen CDN, en een pagina die langer blijft staan, is een andere beslissing dan dit issue).
- **Let op:** de meting van buiten splitst de pagina zelf en de database niet.
  Is de tijd van het maken ooit meer dan een paar tientallen milliseconden, dan hoort een meting op de server erbij.
- **Later:** op 23 november 2026 blokkeerde de beveiliging van mijn.host de IPv6-reeks van de projecteigenaar, omdat de meting van dit script 150 verbindingen in 30 seconden opende.
  Het script wacht daarom een seconde tussen twee runs (`defaultPauseMs`), en de eerdere gedachte dat het IPv6-adres van acceptatie stuk was, klopte niet.

## De antwoordtijd in delen wordt elke dag op de runner van Lighthouse gemeten

- **Datum:** 23 november 2026
- **Besluit:** de workflow Lighthouse draait na de samenvatting `scripts/lighthouse.js response-time` (#1596).
  Dat meet de antwoordtijd in delen vanaf dezelfde runner, met het adres uit `.github/lighthouse.json`, en zet de tabel in de samenvatting.
  Een mislukte meting laat de run niet mislukken en meldt zich in de samenvatting.
  Het budget `lcpMs`, `enforce` en de datum van 7 december 2026 blijven zoals ze zijn, en de pull request beschrijft alleen wat de meting zegt.
- **Waarom:** de 70 tot 340 ms tussen de runner en een thuisverbinding zijn van buiten niet te splitsen, en een meting op de plek waar het verschil ontstaat is de goedkoopste manier om dat te zien.
  Een runner van GitHub staat niet in Nederland, dus een deel is afstand en de LCP uit de controle is een bovengrens.
- **Alternatieven:** meteen een voorstel voor het budget doen (verworpen: de eigenaar wil eerst de cijfers); een runner in een andere regio of een andere dienst (verworpen: gratis runners laten dat niet kiezen); het IPv6-adres in dit issue oplossen (verworpen: dat is een actie van de eigenaar bij de host).
- **Later:** zie _Lighthouse herkent de wachtpagina aan de HTML die het zelf kreeg_ (29 november 2026): een pad dat de wachtpagina krijgt, heeft geen tijden.
  De meting laat de run nog steeds niet mislukken.

## De meting vanaf de runner zegt dat het verschil met thuis afstand is, en we veranderen niets

- **Datum:** 24 november 2026
- **Besluit:** `docs/prestaties.md` beschrijft de antwoordtijd in delen vanaf de runner van Lighthouse, op grond van drie runs (de geplande run van 23 november en twee handmatige runs van 24 november 2026), naast de meting van thuis (#1596).
  Het verschil in wachttijd tussen de runner en thuis, 65 tot 77 ms, is het verschil in rondreis (84 tot 97 ms tegen 20 tot 23 ms), dus afstand en niet de host of de site.
  De LCP uit de dagelijkse controle is een bovengrens voor wat een Nederlandse fan ziet.
  Het budget `lcpMs` blijft 1100, `enforce` blijft `false`, `decideOn` blijft 7 december 2026 en `fixed.baselineKiB` verandert niet.
- **Waarom:** de pagina maken kost op de runner 9 tot 29 ms, de TCP-tijd is nergens ongeveer 250 ms of meer, en de eerste byte is koud 278 tot 321 ms, waarvan ongeveer 190 ms een nieuwe verbinding.
  Drie runs zijn genoeg om de afstand te laten zien, en te weinig om uitschieters van 300 tot 600 ms te verklaren.
- **Alternatieven:** meer handmatige runs doen om de uitschieters te verklaren (verworpen: de beveiliging van de host blokkeerde op 23 november een adres na te snelle metingen, en de uitschieters zijn geen reden om het budget te veranderen); een voorstel voor het budget doen (verworpen: dat hoort bij de beslissing van 7 december, met deze cijfers erbij).
- **Let op:** de plek van de runner staat alleen in het logboek van de geplande run (`us-east-1`, AWS); bij de handmatige runs is hij leeg, en een gratis runner laat die plek niet kiezen.
- **Later:** zie _De grenzen op grootte gaan naar de maten van nu, met dezelfde marge van 5%_ (16 december 2026): `fixed.baselineKiB` is daar wel veranderd.
  Wat deze beslissing over de tijden en de antwoordtijd zegt, blijft gelden.

## Een Builder pusht en opent de pull request zonder akkoord

- **Datum:** 24 november 2026
- **Besluit:** als de laatste controle klaar is, pusht de Builder zelf en opent de pull request.
  Hij vraagt de projecteigenaar niet meer om een akkoord.
  De Builder meldt één keer dat de pull request open is, en alleen daarna als de projecteigenaar of de Coördinator iets moet beslissen.
  Wat blijft: niemand voegt een pull request samen behalve de projecteigenaar, of de Coördinator op zijn staande goedkeuring; een keuze die verandert wat bezoekers zien, gaat nog steeds eerst naar hem; een afwijking van het issue meldt de Builder in de beschrijving en aan de Coördinator.
- **Waarom:** drie Builders wachtten tegelijk op hetzelfde akkoord, en het werk lag stil terwijl de pull request toch pas bij het samenvoegen door de projecteigenaar wordt beoordeeld.
  De reviewer, CI en de regels voor `main` vangen wat een akkoord vooraf zou vangen.
- **Alternatieven:** het akkoord houden, maar alleen voor een afwijking van het issue; de projecteigenaar koos ervoor ook dan te pushen en de afwijking te melden.
  Een akkoord per push houden voor de Builders die de database of de importer raken: het blijft een wachtmoment.

## Auto-fix: de Builder leest CI één keer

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

## De reviewer op Fable staat vooraf in de brief

- **Datum:** 24 november 2026
- **Besluit:** een Builder die niet meer stopt, kan niet om Fable voor de reviewer vragen.
  Daarom beslist de Coördinator dat bij het goedkeuren van de specificatie: raakt het issue de database, de importer, beveiliging, workflows of dependencies, dan vraagt hij de projecteigenaar of de reviewer op Fable draait, en staat het antwoord in de brief.
  Zonder die regel in de brief gebruikt de Builder Sonnet.
- **Waarom:** de Builder had hier het enige moment om te vragen, en dat vervalt.
- **Alternatieven:** altijd Sonnet; of voor die pull requests toch voor de push stoppen.

## Een Builder test lokaal alleen het eigen werk

- **Datum:** 25 november 2026
- **Besluit:** een Builder draait lokaal `pnpm lint`, `pnpm typecheck` en de tests die de gewijzigde code toetsen.
  Een zware controle draait alleen, of voor een deel, als die het werk zelf toetst of de screenshots levert.
  De rest is aan CI.
- **Waarom:** de hele keten kostte bij #1646 16 van de 28 minuten, en CI draait dezelfde controles toch.
  Lint en typecheck zijn goedkoop en voorkomen de meeste extra pushes.
- **Nadeel:** een fout elders komt pas in CI boven, en kost dan een extra push.
- **Alternatieven:** alle tests van de geraakte pakketten; dan draait een wijziging in de database of de site nog steeds minuten.
  Ook de pakketten die ervan afhangen; dan draait een wijziging in `db` of `shared` bijna alles.
  Een tabel met zware controles per soort wijziging; dat is trager en een lijst om bij te houden.
  Ook lint en typecheck aan CI laten; dat bespaart weinig en geeft meer rode runs.
- **Later:** zie _Een Builder draait lokaal niet wat de commit-hook en CI al doen_ (20 december 2026): `pnpm lint` is geen lokale stap meer, en voor de site draait de Builder `test:rules` en `vitest run --changed`.

## De Builder wacht niet op CI

- **Datum:** 25 november 2026
- **Besluit:** de Builder leest CI één keer.
  Wat daarna rood wordt, komt terug via de Coördinator, die voor het samenvoegen kijkt, of via Auto-fix als de projecteigenaar dat aanzet.
- **Waarom:** de app staat niet toe dat een sessie CI met `gh` blijft volgen.
- **Alternatieven:** `gh pr checks --watch`; de uitkomst is dan eerder bekend, maar sessies kunnen het weigeren.
- **Later:** zie _Agents openen pull requests vanaf het account van de projecteigenaar_ (29 november 2026): de Builder zet Auto-fix nu zelf aan; hij leest CI nog steeds één keer en wacht niet.

## De Reviewer neemt de controles uit CI over

- **Datum:** 25 november 2026
- **Besluit:** de Reviewer draait lint, typecheck en tests niet zelf als CI dat doet.
  Alleen voor een vermoede bevinding of een overgeslagen controle draait de Reviewer iets.
- **Waarom:** CI draait ze al, de Builder wacht op het verslag, en de computer is gedeeld.
- **Nadeel:** het verslag kan er zijn voordat CI klaar is.
  De verplichte controle op `main` houdt een rode pull request dan nog tegen.
- **Alternatieven:** alleen de gerichte tests draaien, of alles zo laten; beide kosten tijd voor een uitkomst die CI al geeft.

## Het screenshotscript wacht tot Storybook klaar is met een story

- **Datum:** 26 november 2026
- **Besluit:** bij een story wacht `pnpm screenshots` op de fase `finished` van de weergave in Storybook.
  Bij een fout, een onbekende story of na 30 seconden stopt het script zonder foto van die story.
- **Waarom:** zo staat ook het resultaat van de play-functie op de foto, en een mislukte foto valt meteen op.
- **Alternatieven:** wachten tot `#storybook-root` inhoud heeft, maar een dialoog staat daarbuiten en inhoud kan er staan voordat de play-functie klaar is.
  Luisteren naar de gebeurtenis `storyRendered`, maar dan moet het script luisteren voordat Storybook bestaat, en de gebeurtenis komt ook voor het laatste deel van de weergave.
  Een vaste wachttijd, maar die is soms te kort en altijd traag.

## De hook van de reviewer laat alleen door wat hij zeker herkent

- **Datum:** 29 november 2026
- **Besluit:** de hook leest een opdracht voor `git` en `gh` woord voor woord, zoals de shell die doorgeeft.
  - Tekens die de shell zelf uitwerkt, staan tussen aanhalingstekens, anders blokkeert de hook de opdracht.
  - De reviewer leest met `gh` alleen van github.com.
    Een andere repository heet `owner/naam`, met of zonder `github.com/` ervoor.
  - De opdrachten van `pnpm` vergelijkt de hook als hele tekst, zoals eerst.
- **Waarom:** de hook kan alleen beoordelen wat hij zelf ziet.
  `gh` kent veel schrijfwijzen voor een repository, dus noemen we de goede en niet de foute.
- **Nadeel:** een pad met vierkante haken, zoals dat van een dynamische pagina, vraagt aanhalingstekens.
- **Alternatieven:** de opdracht als tekst blijven vergelijken met een patroon, of de verkeerde schrijfwijzen opsommen.
  Beide missen al snel een vorm.
- **Later:** zie _De reviewer komt uit de plugin_ (29 november 2026): deze hook is weg; de bewaking van de plugin leest `git` en `gh` op dezelfde manier, en de opdrachten van `pnpm` staan in `.claude/reviewer-commands.json`.

## De regels van het project blijven openbaar, de rollen komen uit de plugin `roles`

- **Datum:** 29 november 2026
- **Besluit:** deze repository houdt de regels van het project, een blok `## Roles` in `AGENTS.md` en een paar regels voor wie de plugin niet heeft.
  Hoe een rol werkt, staat in de privéplugin `roles`.
  De Specifier heet voortaan Analyst, en de Operator neemt over wat na het samenvoegen komt.
- **Waarom:** alle projecten delen zo één versie van de rollen, en een les uit het ene project helpt het andere.
  Wie van buiten meedoet, heeft aan `CONTRIBUTING.md` en de checklists genoeg.
- **Alternatieven:** de volledige rolteksten ook hier houden (twee versies die uit elkaar lopen).
  Alleen `CONTRIBUTING.md` en het blok houden (een agent van buiten mist dan feiten over het project).

## Agents openen pull requests vanaf het account van de projecteigenaar

- **Datum:** 29 november 2026
- **Besluit:** we stoppen met de GitHub-app.
  `main` vraagt geen goedkeuring meer, de verplichte controles blijven en niemand slaat ze over.
  Claude Code vraagt niet apart om toestemming voor het samenvoegen.
  Claude blijft de auteur van de commits.
- **Waarom:** Auto-fix werkt alleen op pull requests van het ingelogde account, agents kunnen dan ook het bord bijwerken, en de sleutel en het script van de app zijn niet meer nodig.
  Drie andere projecten werken al zo.
- **Nadeel:** niets houdt het samenvoegen door een agent technisch tegen; alleen de geschreven regel doet dat.
  GitHub stuurt geen melding voor een pull request van het eigen account.
- **Alternatieven:** de app houden, met de verplichte goedkeuring (geen Auto-fix).
  Zonder app, met een vraag om toestemming bij het samenvoegen (een onbewaakte reeks wacht dan steeds).

## De Coordinator voegt samen wat klaar is

- **Datum:** 29 november 2026
- **Besluit:** de Coordinator mag een pull request met squash samenvoegen als het verslag van de reviewer zegt dat hij klaar is, alle controles zijn geslaagd, er geen meer loopt en de laatste commit de beoordeelde is.
  Een pull request die volgens `CONTRIBUTING.md` geen reviewer krijgt, mag na een controle van de gewijzigde bestanden, als de controles groen zijn.
  Niet onder deze goedkeuring vallen pull requests van buiten het project, die van Renovate en de release-pull request.
- **Later:** voor pull requests van Dependabot geldt een eigen goedkeuring (zie _De Coordinator laat de Operator kleine updates van Dependabot samenvoegen_).
  Die van Renovate blijven uitgesloten.
- **Waarom:** werk dat klaar is, wacht niet op de projecteigenaar.
  Wat van buiten komt of nieuwe code van anderen binnenhaalt, bekijkt de projecteigenaar zelf.
- **Alternatieven:** alleen pull requests zonder reviewer, of geen staande goedkeuring (beide laten klaar werk wachten).
- **Later:** zie _Na een verslag met "klaar" leest de Coordinator de herstelcommits, zonder tweede ronde_ en _De staande goedkeuring wacht niet op een ja over de verschillen_ (20 december 2026).
  De laatste commit hoeft niet meer de beoordeelde te zijn als de commits erna alleen bevindingen herstellen.
  De andere voorwaarden blijven.
- **Later:** zie _Een afhankelijk issue start op de branch van het eerste_ (20 december 2026): na een rebase zonder verschil in de eigen commits geldt het verslag ook voor de nieuwe head-commit.

## De reviewer komt uit de plugin

- **Datum:** 29 november 2026
- **Besluit:** de reviewer van de plugin beoordeelt de pull requests, met onze drie checklists en de regels uit `AGENTS.md` op `main`.
  De eigen reviewer en zijn hook vervallen.
  Wat hij mag draaien, staat in `.claude/reviewer-commands.json` als hele opdrachten.
- **Waarom:** één reviewer en één bewaking om bij te houden.
- **Nadeel:** een cloudsessie heeft geen aparte reviewer.
- **Alternatieven:** de eigen reviewer houden naast de plugin.

## De Operator start imports en de release-pull request zelf

- **Datum:** 29 november 2026
- **Besluit:** de Operator volgt de deploys, kijkt na op acceptatie, start daar de imports die een wijziging nodig heeft en draait `pnpm release`.
  De regels voor de pagina Updates en het samenvoegen van de release blijven bij de projecteigenaar.
  Verwijderen en terugzetten van gegevens en alles op productie vragen eerst toestemming.
- **Waarom:** deze stappen op acceptatie zijn herhaalbaar, en wachten op toestemming kost alleen tijd.
- **Alternatieven:** bij elke stap vragen, of de import van de oude site en de release uitzonderen.

## De overstap is één pull request

- **Datum:** 29 november 2026
- **Besluit:** het profiel, de verhuizing van de regels, het verwijderen van de oude rollen en het stoppen met de app gaan in één issue en één pull request.
- **Waarom:** er is geen tussenstand met twee werkwijzen naast elkaar.
- **Nadeel:** een grote pull request, die lastiger te beoordelen en terug te draaien is.
- **Alternatieven:** twee of drie issues na elkaar.

## Een run met de wachtpagina is rood en bewaart niets

- **Datum:** 29 november 2026
- **Besluit:** kreeg een meting van Lighthouse de wachtpagina van de host, dan is de run rood, zegt hij waarom en bewaart hij geen cijfers (#1737).
  - De samenvatting en het log noemen de pagina's, de apparaten en de tijd in UTC.
    Meldingen over budgetten en vaste controles zijn er niet.
  - De run bewaart ook de JSON-rapporten niet, want daarin staan de cijfers.
  - De run doet niets om langs de beveiliging te komen: geen andere User-Agent, niet verbergen dat de browser bestuurd wordt, niet wachten tot de controle voorbij is en niet opnieuw meten.
- **Waarom:** de run heeft de site niet gemeten.
  Groen zou dat verbergen, en cijfers van de wachtpagina maken de geschiedenis onbetrouwbaar.
  Op 29 november 2026 kregen alle 36 metingen de wachtpagina, en de run bewaarde haar cijfers als die van onze site.
- **Nadeel:** de projecteigenaar krijgt een mail op elke dag dat de runner de wachtpagina krijgt.
  Wat de host stuurde, staat niet in een rapport om later te bekijken.
- **Alternatieven:** groen met een waarschuwing; alleen de geraakte metingen weglaten (dan vergelijkt de run halve cijfers); de rapporten wel bewaren en alleen `lighthouse-metrics` niet; niets veranderen.

## Lighthouse herkent de wachtpagina aan de HTML die het zelf kreeg

- **Datum:** 29 november 2026
- **Besluit:** elke meting laat de CLI bewaren wat ze verzamelde (`--gather-mode` en `--audit-mode`), in een tijdelijke map die de run niet bewaart.
  `scripts/lighthouse.js` leest daaruit de HTML van de pagina, en `isWaitPage` uit `apps/design-system-mcp/scripts/wait-page.js` zegt of het de wachtpagina is (#1737).
  - Een pagina die de wachtpagina kreeg, meet de run op dat apparaat niet nog een keer.
    De andere metingen gaan door, zodat de melding alle geraakte pagina's en apparaten noemt.
  - Slaagt de CLI zonder HTML te bewaren, dan faalt de run meteen: niemand kan dan zeggen welke pagina ze mat.
  - Bij de antwoordtijd herkent `scripts/response-time.js` de wachtpagina aan het antwoord zelf, en stopt het met dat pad.
  - Wat de CLI zegt, gaat regel voor regel door `logLine` uit `log-line.js`, want daarin kan tekst van de host staan.
- **Waarom:** het is het antwoord dat de gemeten browser zelf kreeg, en de regel is dezelfde als bij de controles van de deploys.
  Het rapport van Lighthouse bevat de titel van de pagina niet.
  Een proef met Lighthouse 13.6.0 op een nagemaakte wachtpagina gaf de HTML bij status `200`.
- **Nadeel:** bij een foutstatus (400 of hoger), zoals `503`, bewaart Lighthouse geen HTML.
  De run meldt dan alleen dat de meting faalde, na twee nieuwe pogingen, en bewaart ook geen `lighthouse-metrics`.
  De wachtpagina die we tot nu toe zagen, had status `200`.
- **Alternatieven:** een eigen aanvraag naast de meting (die kan een ander antwoord krijgen en is extra verkeer); de aanvraag met `wsidchk` in het adres zoeken (een onderdeel van de beveiliging dat zonder aankondiging kan veranderen); `--ignore-status-code`, zodat ook een andere status HTML geeft (dan meet Lighthouse elke foutpagina, en moet de run zelf weer over de status beslissen).

## De Coordinator laat de Operator kleine updates van Dependabot samenvoegen

- **Datum:** 30 november 2026
- **Besluit:** de Coordinator is verantwoordelijk voor de pull requests van Dependabot en laat het uitvoerende werk aan de Operator.
  - De Operator voegt een pull request met alleen minor- en patch-updates samen, zonder reviewer, en volgt daarna de uitrol.
  - Voor een major-update maakt de Coordinator een issue en meldt hij dat aan de projecteigenaar.
  - De voorwaarden staan in `AGENTS.md`, onder _Dependabot updates_.
- **Waarom:** de projecteigenaar wil kleine updates niet zelf hoeven samenvoegen.
  Een major-update kan iets breken en vraagt een keuze.
  Eén verantwoordelijke voorkomt dat twee agents op elkaar wachten of hetzelfde doen.
  Samenvoegen en de uitrol volgen is uitvoerend werk, dat past bij de Operator.
- **Nadeel:** nieuwe code van anderen komt op `main` en op acceptatie zonder dat iemand de wijziging heeft gelezen.
  De controles in CI, de wachttijd van drie dagen en de voorwaarden beperken dat risico.
  De wachttijd geldt niet voor beveiligingsupdates.
  Het gebeurt alleen als er een sessie van de Coordinator loopt.
- **Alternatieven:** de projecteigenaar voegt alles zelf samen.
  De Coordinator en de Operator mogen het allebei op eigen initiatief; dan is niemand verantwoordelijk.
  De Coordinator voegt zelf samen; dat is uitvoerend werk op een duurder model.
  Of GitHub voegt automatisch samen met een workflow; dan controleert niemand de voorwaarden hierboven.

## Agents lezen het designsysteem met storybook tools, niet met de MCP-server

- **Datum:** 7 december 2026
- **Besluit:** agents lezen de documentatie van het designsysteem met de opdracht `storybook tools` van Storybook 11, in `packages/design-system`: `docs list`, `docs show` en `docs show-story`.
  - `AGENTS.md` (onder _Reading the design system_) en de skill `write-story` zeggen dat.
  - De stap `get-storybook-story-instructions` vervalt: hij heeft geen opdracht in de terminal, en onze afspraken in `packages/design-system/README.md` winnen toch.
  - `.mcp.json` en de MCP-server in de dev-server blijven, voor wie Storybook laat draaien; agents hangen er niet van af.
  - De openbare server op `https://ds.heerenveen.org/mcp/` blijft, voor agents in andere repositories.
  - We nemen niet over: de skills van Storybook zelf, `storybook tools test run` en het gereedschap `test-run`, de pagina voor UI-review en Chromatic.
- **Waarom:** de MCP-server op poort 6006 ging op drie manieren mis.
  Draaide Storybook niet toen een sessie begon, dan bleef de server mislukt tot de projecteigenaar opnieuw verbond.
  Poort 6006 toont de Storybook van één map, vaak niet de worktree van de agent.
  En `pnpm review` stopt die Storybook.
  De opdracht leest de map waarin je hem geeft, ook wat je nog niet hebt gecommit.
  Hij heeft geen server of poort nodig en antwoordt in ongeveer een seconde.
  Hij doet geen verzoek naar een ander domein.
  Op 7 december 2026 logden we elke verbinding, DNS-vraag en `fetch` van `docs list`, `docs show` en `docs show-story`: er was er geen.
  De telemetrie die de opdracht aanroept, staat uit met `core.disableTelemetry` in `.storybook/main.ts`.
- **Alternatieven:** de MCP-server houden en Storybook bij elke sessie laten starten; dat lost de poort en het opnieuw verbinden niet op.
  Een MCP-server per worktree; dan verschilt `.mcp.json` per map, maar dat bestand staat in de repository.
  De skills van Storybook installeren; die kennen onze afspraken niet, en we hebben `write-story`.

## De lat voor grote tekst is 320 pixels met de tekstgrootte van de browser op 200 procent

- **Datum:** 30 november 2026
- **Besluit:** vanaf 320 pixels schuift geen pagina opzij, loopt geen tekst over elkaar en valt niets weg (#1795).
  Dat geldt met de tekstgrootte van de browser op 200 procent, en los daarvan met de tekstafstand van WCAG 1.4.12.
  De twee instellingen hoeven niet tegelijk.
- **Waarom:** 320 pixels is de smalste breedte die we beloven.
  De instelling van de browser is wat een bezoeker gebruikt.
  Geen succescriterium vraagt beide instellingen tegelijk.
- **Alternatieven:** 360 pixels met `font-size` in de console, zoals de checklist eerst deed (dat meldt ook problemen die een bezoeker met een groter lettertype niet ziet).
  Beide instellingen tegelijk (veel meer werk).

## CI meet of een pagina met grote tekst opzij schuift

- **Datum:** 30 november 2026
- **Besluit:** de controle van de pagina's meet ook met tekst op 200 procent en met de tekstafstand (#1795).
  Op overlap let een mens.
- **Waarom:** het kost wat tijd in CI en niets van het verbruik van agents.
  Overlap vindt een programma niet betrouwbaar.
- **Alternatieven:** een vaste stap in de eindcontrole van de builder (kost elke keer verbruik en hangt van discipline af), of allebei.
- **Keuzes bij het bouwen** (13 december 2026):
  - `checkPage` zet de tekstgrootte met `Page.setFontSizes` op de geladen pagina, zonder haar opnieuw te laden.
    Grenzen in media queries en container queries in `rem` bewegen dan op dezelfde manier mee als bij een verse pagina.
    Opnieuw laden zou de stand van een pagina na een formulier wissen.
  - De drie metingen op 320 pixels staan los van elkaar en melden elk een eigen regel.
    Daarna staan de tekstgrootte en de tekstafstand weer zoals ze waren.
  - Voor elke meting maakt de controle lopende CSS-overgangen af, en meet ze waar de pagina uitkomt.
    Zonder dat was de knop van een schakelaar nog onderweg naar zijn nieuwe plek, en leken vier pagina's 22 tot 27 pixels te breed.
  - Het beheer herkent de controle aan het pad `/beheer`.
    Alle andere pagina's die `checkPage` ziet, ook in de andere tests van de site, meet ze mee.
    In 31 aanroepen in de tests van Fans doet de test niets met de uitkomst: daar faalt nog niets.

## De reviewer wacht tot elk verschil met het issue in het issue staat

- **Datum:** 14 december 2026
- **Besluit:** we scherpen _The final check_ in `AGENTS.md` aan (#2116) en maken geen tweede lijst.
  - De Builder legt het hele issue naast de diff, ook de tekst boven de criteria.
  - Elk verschil staat in de beschrijving van de pull request, onder _Verschil met het issue_.
  - De Builder pusht en opent de pull request, maar start de reviewer pas als het issue voor elk verschil een regel "Aangevuld" heeft.
  - De sectie krijgt opdrachten die de open vakjes, de oudere beslissingen en woorden als "every" en "alleen" vinden.
  - Een regel **Later:** staat onderaan de oude beslissing, nooit midden in een lijst.
- **Waarom:** we telden de 64 laatste pull requests met een verslag (#1970 tot en met #2115).
  79 van de 145 bevindingen vroegen geen wijziging in de code.
  Van de 38 eerste verslagen met "niet klaar" hadden er 14 alleen zulke blokkerende bevindingen.
  Die bevindingen gaan het vaakst over een verschil met het issue, tekst die niet klopt of een ontbrekende beslissing.
  _The final check_ noemt die soorten al.
  Wat daar een opdracht kreeg, zoals te brede commentaarregels, komt niet meer terug.
- **Nadeel:** bij een verschil wacht de Builder op de projecteigenaar.
  CI loopt intussen door, dus het wachten kost geen machinetijd.
- **Alternatieven:** een korte eigen stap vlak voor het openen van de pull request; een tweede lijst zegt hetzelfde en wordt ook overgeslagen.
  Alleen een kopje in het sjabloon, zonder te wachten; dan zegt het verslag nog steeds "niet klaar".
- **Later:** zie _De reviewer start zonder te wachten op een regel "Aangevuld"_ (20 december 2026): de Builder wacht niet meer op de regel "Aangevuld", behalve bij een verschil dat de projecteigenaar zelf vraagt.
  De rest van het besluit blijft gelden.

## De grenzen op grootte gaan naar de maten van nu, met dezelfde marge van 5%

- **Datum:** 16 december 2026
- **Besluit:** `fixed.baselineKiB` in `.github/lighthouse.json` krijgt de maten van de site van nu, en `sizeMarginPercent` blijft 5 (#2156).
  Vóór de lancering maken we niets kleiner.
- **Waarom:** een controle die elke dag rood is, laat een nieuwe sprong niet zien.
  De oude grenzen kwamen uit de runs van 15 tot en met 22 november 2026, en de pagina's zijn er sinds 6 december overheen gegroeid.
- **Alternatieven:** een ruimere marge van 10%; een sprong valt dan later op.
  Eerst de pagina's kleiner maken; de controle blijft tot dan rood.

## Een run die rood is om een grootte, lossen we binnen een week op

- **Datum:** 16 december 2026
- **Besluit:** faalt de dagelijkse controle op een grootte, dan maken we binnen een week de pagina kleiner of verhogen we de basiswaarde (#2156).
  In de pull request die verhoogt, staat wat groter werd.
- **Waarom:** zo blijft de controle niet weer weken rood.
- **Alternatieven:** alleen nieuwe getallen, zonder regel.

## De reviewer start zonder te wachten op een regel "Aangevuld"

- **Datum:** 20 december 2026
- **Besluit:** de Builder noemt elk verschil met het issue in de pull request en start de reviewer direct (#2247).
  - Elk verschil staat met de reden onder _Verschil met het issue_, en de Builder stuurt de Coordinator de lijst in één bericht.
  - De reviewer noemt zo'n verschil onder _Open punten_; het is geen bevinding.
    Een verschil dat er niet staat, blijft een bevinding.
  - Een fout in toegankelijkheid, redactie, code of beveiliging blijft een bevinding, ook als de beschrijving het verschil noemt.
  - Een verschil dat de projecteigenaar zelf vraagt, krijgt nog wel vóór de review een regel "Aangevuld".
  - Het profiel in `AGENTS.md` heeft de regel `Differences from the issue`, zodat de plugin `roles` hetzelfde doet.
- **Waarom:** het wachten kostte op 20 december 2026 bij twee pull requests 39 en 7 minuten.
  De projecteigenaar keurt zo'n verschil bijna altijd goed.
- **Alternatieven:** de regel "Aangevuld" zo vroeg mogelijk vragen; dan wacht de Builder nog steeds.

## De staande goedkeuring wacht niet op een ja over de verschillen

- **Datum:** 20 december 2026
- **Besluit:** de Coordinator mag een pull request met verschillen samenvoegen onder de staande goedkeuring (#2247).
  Na het samenvoegen legt de Coordinator de verschillen in één bericht aan de projecteigenaar voor.
  Bij een ja zet de Coordinator de regel "Aangevuld" in het issue.
  Een verschil dat de projecteigenaar afkeurt, krijgt een nieuw issue.
- **Waarom:** de projecteigenaar oordeelt achteraf en kijkt op acceptatie voordat iets live gaat.
- **Nadeel:** iets wat de projecteigenaar nog niet zag, staat al op `main` en op acceptatie.
- **Alternatieven:** met samenvoegen wachten op een ja.

## Na een verslag met "klaar" leest de Coordinator de herstelcommits, zonder tweede ronde

- **Datum:** 20 december 2026
- **Besluit:** een tweede ronde komt er als het eerste verslag "niet klaar" zegt (#2247).
  Na "klaar" komt er alleen een als latere commits meer doen dan bevindingen uit het verslag herstellen.
  - Zegt het verslag "klaar" en herstelt de Builder toch een kleine bevinding, dan noemt de Builder in een reactie welke commit welke bevinding herstelt.
  - De Coordinator leest de commits na de beoordeelde commit.
    Herstellen ze alleen bevindingen uit het verslag en is elke controle geslaagd, dan voegt de Coordinator samen, met `--match-head-commit` op de commit die de Coordinator las.
  - Doen de commits meer, zoals een andere opmaak, dan komt er eerst een nieuwe ronde.
  - De grens van twee rondes blijft.
- **Waarom:** de goedkeuring geldt voor de beoordeelde commit, en zo ziet toch iemand wat daarna kwam.
- **Alternatieven:** kleine bevindingen niet meer herstellen; na elke push opnieuw beoordelen.

## Een afhankelijk issue start op de branch van het eerste

- **Datum:** 20 december 2026
- **Besluit:** de Builder van een afhankelijk issue start op de branch van de eerste pull request, zodra die open is (#2250).
  - De tweede pull request heeft die branch als basis, zodat CI en de reviewer alleen het eigen werk zien.
  - Verandert de eerste branch, dan neemt de tweede Builder dat over.
  - Na het samenvoegen van de eerste gaan de eigen commits met `git rebase --onto` op `main`, zonder nieuw akkoord.
  - Toont `git range-diff`, vanaf de beoordeelde commit, geen verschil, dan geldt het verslag van de reviewer ook voor de nieuwe head-commit, als elke controle opnieuw slaagt.
    Zo niet, dan komt er een nieuwe ronde, binnen de grens van twee.
    Commits die alleen bevindingen herstellen, vallen onder de regel voor herstelcommits.
  - De staande goedkeuring dekt nooit een pull request met een andere basis dan `main`, of vóór de rebase.
    GitHub zet de basis zelf op `main` als het de branch van de eerste verwijdert, en dan is de rebase nog niet gedaan.
  - Er is hoogstens één migratie tegelijk onderweg.
  - Het profiel in `AGENTS.md` heeft de regel `Dependent issues`, zodat de plugin `roles` hetzelfde doet.
- **Waarom:** het wachten op het samenvoegen is het grootste deel van de doorlooptijd.
  Op 20 december 2026 kostte het bij #2231 78 minuten.
- **Nadeel:** herstel in de eerste pull request kan werk in de tweede geven.
- **Alternatieven:** wachten met de tweede Builder tot de eerste is samengevoegd; beide issues in één pull request (te groot voor één review).

## Een Builder draait lokaal niet wat de commit-hook en CI al doen

- **Datum:** 20 december 2026
- **Besluit:** een Builder draait `pnpm lint` niet meer lokaal, behalve na een wijziging aan de regels of de configuratie van ESLint, Stylelint of Prettier.
  `pnpm typecheck` draait één keer, vlak voor de eerste push, en daarna alleen na een herstel in TypeScript.
  Bij een wijziging in `apps/site` draait hij na de laatste commit `pnpm --filter site test:rules` en `vitest run --changed origin/main`, elk één keer.
  Alle tests van de site draait hij niet.
  Na een herstel draait hij alleen de testbestanden die faalden en de tests van wat het herstel raakt.
  Voor de andere pakketten blijft het bij de tests die de gewijzigde code toetsen (#2249).
  De tests van `scripts/`, `apps/site/scripts/` en de hoofdmap draait hij met `node --test`, ook bij een wijziging in de site.
  - `test:rules` draait de tests in `apps/site/src` die bestanden van het project van schijf lezen.
    Ze staan in `apps/site/rules-tests.ts`.
    `src/rules-tests.test.ts` faalt als een test die `node:fs`, `import.meta.glob` of `?raw` gebruikt daar niet in staat.
- **Waarom:** de commit-hook en CI doen lint al, en op 20 december 2026 ging 63% van de actieve tijd van twee Builders naar controles.
  `vitest --changed` volgt imports en ziet een test die een bestand leest dus niet; samen met `test:rules` dekt het wat de wijziging kan raken.
  Gemeten op die dag: de tests die bestanden lezen duurden 4,4 seconden, en bij een smalle wijziging kost dit veel minder dan alle tests.
- **Nadeel:** een fout die alleen de volledige controle van lint ziet, komt pas in CI boven.
  Een test die bestanden leest via een hulpbestand, ziet de controle van de lijst niet.
  Bij een brede wijziging scheelt `--changed` weinig: 398 van de 487 testbestanden in 170 seconden.
- **Alternatieven:** lint één keer voor de push; alleen `test:rules` en de eigen tests (sneller, maar meer rode runs in CI); alle tests één keer.

## Een deploy probeert een verbinding met de host zelf opnieuw

- **Datum:** 20 december 2026
- **Besluit:** elke stap in `acceptance.yml` en `storybook.yml` die iets op de host zet, krijgt hoogstens drie pogingen met 60 seconden ertussen, en een poging om te verbinden stopt na 30 seconden (`ConnectTimeout`, #2263).
  De pogingen staan op één plek, `scripts/retry.sh`.
  Het script probeert na elke fout opnieuw, niet alleen na een fout van het netwerk.
  Het mag alleen om een opdracht staan die zonder schade twee keer kan draaien, zoals `rsync` en `touch tmp/restart.txt`.
- **Waarom:** van 4 tot en met 20 december 2026 mislukte de kopie van de site tien keer op het netwerk, en iemand startte de run met de hand opnieuw.
  Een nieuwe run bouwt alles opnieuw, terwijl alleen de verbinding mislukte.
  De foutcodes van `rsync` en `ssh` zeggen niet betrouwbaar of het netwerk de oorzaak was, en een andere fout kost zo alleen twee minuten extra.
- **Nadeel:** niet bewezen is dat een nieuwe poging vanaf dezelfde runner slaagt.
  Blijkt dezelfde runner de host niet te bereiken, dan kijken we opnieuw.
- **Alternatieven:** alleen de optie `ConnectionAttempts` van `ssh` (de pogingen volgen elkaar na een seconde op, en een verbroken verbinding valt erbuiten); de hele run automatisch opnieuw starten (een andere runner, maar een extra workflow met meer rechten); een actie van derden (een dependency voor een paar regels shell).
- **Later:** 21 december 2026 (#2287): drie pogingen in drie minuten haalden een storing van de host van ongeveer vijf minuten niet, en twee deploys mislukten daardoor.
  `scripts/retry.sh` probeert nu om de 30 seconden opnieuw tot 15 minuten na de eerste poging, per stap, en de deploy-taken van `acceptance.yml` en `storybook.yml` stoppen na 60 minuten (`timeout-minutes`).
  Waarom 15 minuten: drie keer de langste storing die we zagen; een tijdsgrens blijft kloppen als een poging zelf lang duurt.
  Waarom 60 minuten: drie stappen van hoogstens 15 minuten en ongeveer tien minuten gewoon werk is 55, dus de grens van het script komt altijd vóór de time-out van de taak, en een vastgelopen taak houdt de wachtrij niet urenlang vast.
  De pauze en de duur staan in `RETRY_PAUSE` en `RETRY_DEADLINE`, die alleen de tests zetten.
  Alternatieven: 10 minuten (minder ruimte bij een langere storing); één tijdsgrens voor de hele taak (een lange storing bij de kopie laat dan geen tijd voor de herstart).

## Een projectskill voor een ronde inleidingen van spelers

- **Datum:** 23 december 2026
- **Besluit:** de skill `write-introductions` in `.claude/skills/` legt vast hoe een ronde inleidingen van spelers gaat (#2499).
  Voor de regels van de teksten verwijst ze naar `apps/site/src/player-introductions.md`.
- **Waarom:** de werkwijze zat alleen in de sessies van de eerste twee rondes.
  Regels op twee plaatsen lopen uit elkaar.
- **Alternatieven:** alles in `player-introductions.md` zetten, of elke ronde in de opdracht van de sessie uitleggen.
