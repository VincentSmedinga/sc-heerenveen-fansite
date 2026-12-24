# Een wijziging van Wikipedia krijgt een betrouwbaarheid, en een verdachte wijziging wacht

- **Datum:** 30 oktober 2026
- **Besluit:** de importer geeft elke wijziging van een wedstrijd of doelpunt een soort (#460):
  - **Nieuwe informatie** gaat meteen door, zonder melding: een nieuwe wedstrijd, een uitslag binnen drie dagen na de aanvang, doelpuntenmakers bij een wedstrijd die er geen had of doelpunten erbij, een aanvangstijd, een datum of een uitstel voor een wedstrijd die niet is gespeeld, en verlenging of strafschoppen die bij dezelfde score verschijnen.
  - **Een verbetering van kort geleden** gaat door, met een waarschuwing en een regel in `match_changes`: een uitslag die minder dan 24 uur nadat hij voor het eerst stond verandert, bij een wedstrijd van minder dan drie dagen geleden, en een doelpunt dat verandert bij zo'n wedstrijd.
  - **Verdacht** wacht: de wedstrijd en de doelpunten in de database veranderen niet, en de site toont de oude waarde zonder melding.
    Alles wat de regels niet noemen is verdacht.
    De nieuwe waarde staat in `match_changes` en in `pnpm run import:status`.
  - Een verdachte wijziging wordt overgenomen als dezelfde waarde zeven dagen op de pagina blijft staan of als een mens hem accepteert (`pnpm run import:changes accept`).
    Hij vervalt als Wikipedia de oude waarde terugzet of er iets anders van maakt, of als een mens hem afwijst.
    Wat een mens afwees, komt niet terug zolang de pagina dezelfde waarde toont.
- **Grenzen:** 24 uur voor een verbetering, drie dagen voor een recente wedstrijd, zeven dagen voor een wijziging die wacht en zes wedstrijden voor een run.
  Ze zijn strikt: precies 24 uur of precies drie dagen valt buiten het venster.
  De proef op de echte pagina's van de zeven seizoenen 2020/21 tot en met 2026/27 gaf 735 wijzigingen die alle nieuw waren, geen enkele verdachte, en hoogstens elf wijzigingen in één lezing (de aanvangstijden), die niets overschrijven.
  Daarom veranderen de grenzen niet.
  De tabel `match_changes` verzamelt vanaf nu zelf wat er echt gebeurt, want de bewerkingsgeschiedenis van Wikipedia is voor ons gesloten (`/w/`).
- **Keuzes bij het bouwen** (1 november 2026):
  - Een uitslag die tussen 24 uur en drie dagen na de eerste keer verandert, valt in geen regel.
    Verdacht is wat de regels niet noemen, dus hij wacht.
  - Meer dan zes wedstrijden in één run die iets overschrijven wat we al hadden, lijken op een bewerking van de hele pagina.
    De wedstrijden die al wachten en nog op de pagina staan, tellen mee.
    De run schrijft dan niets, behalve de wijzigingen die wachten, en telt als mislukt.
    Het invullen van wat leeg was telt niet mee, zodat de aankondiging van elf aanvangstijden gewoon doorgaat.
    De pagina blijft vastgehouden tot de wijzigingen besloten zijn of zeven dagen hebben gestaan.
  - Een uitslag die pas komt nadat de import de pagina na de eerste drie dagen zag zonder uitslag, is verdacht.
    Was de import er in die dagen niet (een storing), dan is de uitslag gewoon nieuw.
  - Een wedstrijd die weer de waarde krijgt die hij in de laatste zeven dagen had, of een waarde die is afgewezen, is verdacht: dat kan een bewerkingsoorlog zijn.
    Daarvoor bewaart de import ook de verbeteringen die hij overnam.
  - De eerste lezing van een seizoen neemt alles over.
    Er staat dan nog niets in de database dat van Wikipedia komt, want de verzonnen wedstrijden van de seed worden zo vervangen.
  - Een afgelopen seizoen verandert niet meer, dus een wijziging daarin die iets overschrijft is verdacht.
    Wat leeg was invullen mag wel (de stand na 90 minuten van #300, doelpuntenmakers bij een wedstrijd die er geen had), en een nieuwe wedstrijd ook.
    Zo hoeft een nieuwe kolom geen opdracht van de eigenaar om een seizoen bij te werken.
    De uurlijkse import leest zo'n seizoen niet, dus de zeven dagen tellen pas bij de volgende `pnpm run import:season`, of een mens besluit.
  - Een andere link voor dezelfde tegenstander en een doelpunt dat alleen zijn speler of pagina krijgt, zijn nieuwe informatie.
    Een andere spelling van de naam, een ander stadion en een andere datumtekst die al een waarde hadden, overschrijven iets en volgen de regels van een uitslag.
  - De stand en de selectie volgen Wikipedia zoals voorheen, tenzij de hele pagina vastgehouden wordt.
    Een melding per mail komt er niet: de eigenaar kijkt in het overzicht.
- **Waarom:** iedereen kan Wikipedia bewerken, en wij nemen over wat daar staat.
  Tot nu namen we elke wijziging over, met een waarschuwing na drie dagen voor een uitslag, en een andere doelpuntenmaker viel niet op.
  Een vandaal kan zo een uitslag of een scorer op onze site zetten.
  Echte verbeteringen blijven zichtbaar na zeven dagen of na een opdracht, en een bewerking die snel wordt teruggedraaid, bereikt de site nooit.
  De regels gebruiken alleen wat de import zelf ziet, want de geschiedenis van de pagina is voor ons gesloten.
- **Nadeel:** een echte verbetering van een uitslag na meer dan een dag staat pas na zeven dagen op de site, of na een opdracht.
  Een wedstrijd die Wikipedia verwijdert, blijft zeven dagen op de site staan.
- **Alternatieven:** alles blijven overnemen, met meer waarschuwingen (de site toont wat een vandaal schrijft).
  Elke wijziging van een bestaande wedstrijd laten wachten op een mens (te veel werk voor een tikfout).
  Een andere bron naast Wikipedia (rechten en kosten, zie de beslissing over Wikipedia als enige bron).
  De bewerkingsgeschiedenis van Wikipedia lezen (staat onder `/w/`, gesloten voor ons).
  Een uitslag in het gat tussen 24 uur en drie dagen wel overnemen (een vandaal wacht dan twee dagen en komt erdoor).
- **Later:** zie _Een uitslag die verandert, nemen we over, en na drie dagen met een waarschuwing_.
- **Later:** een wedstrijd met een markering van de redactie volgt andere regels; zie _De invoer van de redactie staat in de gewone tabellen, met een markering_ en _Bij een verschil blijft de invoer staan en schrijft de import het op_.
- **Later:** een mens accepteert of wijst een wijziging ook af in het beheer, niet alleen met `pnpm run import:changes`; zie _Een vastgehouden wijziging van Wikipedia beslist een beheerder in het beheer, in de schermen van de wedstrijden_ in `site/`.
  Het scherm en het commando gebruiken dezelfde code (`decideChange`), en een wijziging in een afgelopen seizoen neemt alleen een mens over.
- **Later:** zie _Het seizoen dat net voorbij is, wordt tot 1 september nog elke week gelezen_ (9 november 2026): in juli en augustus leest de uurlijkse import het seizoen dat net voorbij is elke week.
  Een wijziging die daar wacht, neemt de lezing van een week later over als de pagina nog dezelfde waarde toont, zonder `pnpm run import:season`.
- **Later:** zie _In een seizoen dat voorbij is wint Wikipedia niet vanzelf van de redactie_ (10 november 2026): de zeven dagen gelden alleen nog in het lopende seizoen.
  Een wijziging van een seizoen dat voorbij is wacht tot een mens besluit, ook bij `pnpm run import:season` en bij de lezing van elke week in juli en augustus.
- **Later:** zie _Een wedstrijd met inbreng van fans gaat alleen na een bevestiging weg, en een andere rondenaam is dezelfde wedstrijd_ (23 december 2026): zo'n weghalen telt na zeven dagen niet meer mee voor de grens van zes wedstrijden.
