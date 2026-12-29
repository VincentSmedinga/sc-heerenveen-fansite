# Bronnen

Dit document beoordeelt de bronnen die we voor de site hebben overwogen: 54 bronnen met hun feeds, waaronder zes podcasts.
Elke bron krijgt één besluit, met een reden.
De bronnen met het besluit "nemen" staan in het register (`realSources` in `packages/db/src/seed.ts`) en draaien mee in de import.
Dit document is de enige plek met de lijst; de andere documenten verwijzen hiernaartoe.
Ons eigen forum, sc Heerenveen Forum, staat ook in het register (#15); het is geen nieuwsbron en valt buiten deze beoordeling.

De besluiten zijn voorstellen, tot de projecteigenaar de pull request samenvoegt.
Het beleid erachter staat in _Een bron nemen we als zijn feed over de club gaat en `robots.txt` ons toelaat_ in [`beslissingen/importer/`](beslissingen/importer/).

## De controle van 24 oktober 2026

Op 24 oktober 2026 hebben we elke feed en elke `robots.txt` één keer opgehaald.
Bij De Telegraaf en bij de twee podcasten die we nemen draaiden we daarna de importer lokaal, om te zien dat hij de feed zonder aanpassing leest.
We deden dat met de user agent van de importer, `scHeerenveenFansite/0.1.0 (+https://github.com/VincentSmedinga/sc-heerenveen-fansite)`.
Een pad dat `robots.txt` voor ons weigert, hebben we niet opgehaald.
Een feed die doorverwees, hebben we op het nieuwe adres één keer opgehaald.
Wat we vonden, is een momentopname van die dag.
Omrop Fryslân hebben we op 25 oktober 2026 nog eens gelezen, en NOS, het Algemeen Dagblad en ESPN NL op 26 oktober 2026.
De Gelderlander en de feed van de sport van Rijnmond lazen we op 1 november 2026.
Alle zes deden we met een run van de importer (zie bij de bron).
De sportfeed van RTV Noord, de twee feeds van OOG Groningen en het Dagblad van het Noorden lazen we op 9 november 2026; de eerste twee met een run van de importer.
De kranten van Mediahuis, de kranten van DPG Media, NRC, De Flevopost en het Nederlands Dagblad lazen we op 18 november 2026, allemaal met een run van de importer.
De sportfeed van L1 Nieuws lazen we op 27 november 2026 nog eens, met een run van de importer.

- **Wat we tellen:** het aantal berichten, de datum van het nieuwste (in UTC) en hoeveel berichten over sc Heerenveen gaan.
  Een bericht gaat over de club als "Heerenveen" in de kop of in de categorieën staat, zonder op hoofdletters te letten.
  Staat het woord alleen in de intro, dan zeggen we dat erbij.
  Heerenveen is ook een plaats, dus de telling kan iets te hoog zijn.
  De tellingen zochten alleen het Nederlandse woord "Heerenveen".
  In het Fries heet de club "Hearrenfean", en dat telden we niet mee (#270).
  Alleen bij Omrop Fryslân en bij Sportcast hebben we het Friese woord nagekeken; bij de andere bronnen kende de telling alleen het Nederlandse woord.
- **Of de feed werkt:** de feed is geldige RSS of Atom en de importer leest hem (dezelfde code als de import, `readFeed`).
- **Betaalmuur:** de feed zegt zelf welke berichten achter de betaalmuur staan.
  De Leeuwarder Courant en De Telegraaf doen dat met het element `<premium>`, Voetbal International met een categorie `PRO`, en het Algemeen Dagblad en De Gelderlander met het element `<dpp:paid>`.
  Staat er bij een bron niets over de betaalmuur, dan geeft de feed geen teken.
- **`robots.txt`:** we lezen de regels voor onze user agent met dezelfde code als de fetcher.
  Een `robots.txt` die niet bestaat (404) laat alles toe.
  Veel bronnen weigeren in hun `robots.txt` bij naam crawlers van AI-bedrijven; wij staan niet in die lijsten.
- **De voorwaarden:** we lazen de pagina met voorwaarden van de bron, voor zover die openbaar en te vinden was.
  Van de Leeuwarder Courant, De Telegraaf, het Algemeen Dagblad, De Gelderlander en De Stentor konden we de voorwaarden niet lezen: onze leesdienst kreeg die sites niet te zien, en we hebben dat niet omzeild.
  Bij die vijf gaat het alleen om wat hun `robots.txt` zegt, waarin de voorbehouden staan en dat naar de voorwaarden verwijst.
  Het Algemeen Dagblad probeerden we op 26 oktober 2026 nog eens, zie bij de bron.
  Is er geen pagina met voorwaarden, dan staat dat erbij.

### Wat we standaard tonen

Dit geldt voor elke bron, tenzij er bij de bron iets anders staat.
We tonen de kop, de link, de naam van de bron en de tijd van publicatie.
We tonen geen intro, geen foto en geen ingesloten inhoud.
Een bericht achter de betaalmuur krijgt de tekst "voor abonnees".
Dat volgt uit principe 1 en 2 van het hoofdstuk Redactie van Storybook, en elke bron in het register heeft deze strengste instelling.
Meer dan dit tonen we alleen met schriftelijke toestemming van de bron.
Bij elke bron staat of de voorwaarden daar iets over zeggen.

### De besluiten

- **Nemen:** de berichten in de feed gaan (bijna) allemaal over sc Heerenveen en `robots.txt` laat ons de feed lezen.
  Een feed die ook over andere onderwerpen gaat, nemen we met het relevantiefilter (`club`, #74): de import beoordeelt elke kop, en de site toont alleen wat over de club gaat.
  Het filter heeft daarvoor ook de wedstrijden van het lopende seizoen nodig: een kop over de tegenstander is `relevant` vanaf de dag nadat beide clubs hun vorige wedstrijd speelden (3 tot 5 dagen voor de wedstrijd) tot 3 dagen na de wedstrijd (#315, #1008).
  Dat staat dan bij de bron.
- **Nemen na het relevantiefilter (#74):** een brede feed met regelmatig berichten over de club, die ook over andere onderwerpen gaat.
  Het filter is er nu.
  Deze bronnen staan nog niet in het register: ze komen erin, met het filter `club`, zodra ze aan de beurt zijn.
- **Eerst toestemming:** de bron moet eerst schriftelijk ja zeggen.
- **Afwijzen:** de feed werkt niet, gaat niet over sc Heerenveen, of `robots.txt` weigert ons.
  De feeds van andere clubs vallen hieronder, want de site gaat over sc Heerenveen.

De podcasts staan samen in het deel _Podcasts_, met dezelfde besluiten als de andere bronnen.

Een voorbehoud tegen datamining in `robots.txt` of de voorwaarden staat bij de bron.
Het houdt het besluit "nemen" niet tegen zolang de feed voor ons openstaat.
Zegt een bron dat we moeten stoppen, dan zetten we hem meteen uit (`enabled` in het register) en schrijven we dat hier op.

### Overzicht

| Besluit                             | Bronnen                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| ----------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Nemen                               | Leeuwarder Courant (twee feeds, één met het filter), Voetbal International (tagfeed), De Telegraaf (de tagfeed en twee sportfeeds met het filter), Dagblad van het Noorden, Friesch Dagblad, De Limburger, Noordhollands Dagblad, De Gooi- en Eemlander, Haarlems Dagblad, Leidsch Dagblad, IJmuider Courant, De Flevopost (allemaal met het filter), De Stentor, Brabants Dagblad, Tubantia, Eindhovens Dagblad, BN DeStem, PZC, de Volkskrant, Trouw, Het Parool (allemaal met het filter, uitgever DPG Media), Nederlands Dagblad (met het filter), Omrop Fryslân (met het filter), NOS (met het filter), Algemeen Dagblad (met het filter), De Gelderlander (met het filter), ESPN NL (met het filter), Rijnmond (sportfeed, met het filter), RTV Noord (sportfeed, met het filter), OOG Groningen (twee feeds, één met het filter), L1 Nieuws (sportfeed, met het filter), Omroep Abe (podcast), Radio Camataru (podcast), De Bestuurskamer (podcast), Sportcast (podcast, gelezen met de YouTube Data API) |
| Nemen na het relevantiefilter (#74) | Voetbal International (brede feed)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| Eerst toestemming                   | sc Heerenveen (officieel nieuws)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| Afwijzen                            | RTV Drenthe, RTV Oost, Omroep Gelderland, RTV Utrecht, Omroep Flevoland, NH Nieuws, Omroep West, Omroep Zeeland, Omroep Brabant, Eredivisie.nl, NRC, Reformatorisch Dagblad, Het Financieele Dagblad, Barneveldse Krant, FC Groningen, PEC Zwolle, NOS Voetbalpodcast, De Derde Helft                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |

## Nemen

### Leeuwarder Courant

Al in het register (#72).

- **Domein:** `www.lc.nl`
- **Soort:** nieuws, regionaal dagblad
- **Uitgever:** `mediahuis`, en de krant gaat voor: een artikel dat meer kranten van Mediahuis hebben, tonen we bij deze krant (#1711, zie _De Mediahuis-kranten_).
- **Feed:** `https://www.lc.nl/sport/sc-heerenveen/rss/`
  - Werkt: ja, RSS 2.0 met 50 berichten; het nieuwste is van 23 oktober 2026, het oudste van 15 augustus 2026.
  - Over sc Heerenveen: 47 van de 50 noemen Heerenveen in de kop of de categorieën.
  - Betaalmuur: ja, 8 van de 50 berichten staan erachter.
- **Tweede feed, de hele sportrubriek (#1353):** `https://www.lc.nl/sport/rss/`, met het filter `club`.
  - Waarom: de krant zet een bericht over mensen van de club soms onder de algemene sportrubriek en niet onder die van de club, zoals het artikel over Foppe de Haan als bondscoach van Tuvalu.
  - Werkt: ja, RSS 2.0 met 50 berichten, van 6 tot 16 november 2026, dus ongeveer vijf per dag; dezelfde opbouw, dezelfde `guid`s, dezelfde `<premium>`-markering en dezelfde tijdzone als de feed over de club.
    7 van de 50 staan ook in de feed over de club, met dezelfde `guid` en link.
    Verder gaat het vooral over Friese sport: Cambuur, amateurvoetbal, schaatsen.
  - Gemeten op 17 november 2026, met één run van de importer op een lege database: 50 berichten gelezen, waarvan 43 nieuw en 7 al uit de feed over de club.
    Het filter gaf 10 keer `relevant` (de 7 gedeelde en 3 nieuwe, waaronder het artikel over Foppe de Haan), 2 keer `doubtful` en 38 keer `irrelevant`; de importer sloeg niets over.
    Van de 43 nieuwe berichten staan er 15 achter de betaalmuur (`<premium>`, per domein al ingesteld).
    Dat zijn zo'n drie nieuwe berichten in tien dagen op de site.
  - Een bericht dat beide feeds hebben, is één rij, en blijft `relevant` in welke volgorde de feeds ook draaien (zie _Een bericht dat een feed zonder filter aanbiedt, blijft `relevant`_ in [`beslissingen/importer/`](beslissingen/importer/)).
- **`robots.txt`:** laat ons de feed toe, ook `/sport/rss/` (op 17 november 2026 gelezen, met onze user agent).
  Bovenaan staat een voorbehoud: alle rechten zijn voorbehouden, de inhoud is alleen voor persoonlijk gebruik, en de site mag niet worden gebruikt voor tekst- en datamining, scrapen of het automatisch verzamelen van gegevens.
  Het verwijst daarvoor naar artikel 4 van de Europese richtlijn voor auteursrecht in de digitale eengemaakte markt en naar de voorwaarden van de site.
- **Voorwaarden:** niet gelezen (zie _De controle_).
- **Meer tonen:** het voorbehoud zegt dat we de inhoud niet mogen hergebruiken; meer dan de standaard kan alleen met toestemming.
- **Besluit: nemen.**
  De feed gaat bijna helemaal over de club en `robots.txt` laat ons de feed lezen.
  Het voorbehoud tegen datamining houdt dat niet tegen; we tonen alleen de kop, de link, de bronnaam en de tijd.
  Voor de tweede feed is er geen nieuwe beoordeling: het is dezelfde bron met dezelfde regels.

### Voetbal International, de tagfeed over sc Heerenveen

Al in het register (#142).

- **Domein:** `www.vi.nl`
- **Soort:** nieuws, landelijk voetbaltijdschrift
- **Feed:** `https://www.vi.nl/feed/news.xml?tag=sc-heerenveen`
  - Werkt: ja, RSS 2.0 met 24 berichten; het nieuwste is van 21 oktober 2026, het oudste van 8 oktober 2026.
  - Over sc Heerenveen: alle 24 hebben Heerenveen in de categorieën, 13 ook in de kop.
  - Betaalmuur: ja, 5 van de 24 berichten hebben de categorie `PRO` (het patroon `vi.nl/pro`).
- **`robots.txt`:** laat ons de feed toe.
  Alleen `/admin/`, `/requests/`, `/zoeken` en een paar andere paden zijn gesloten.
  Er staat geen voorbehoud tegen datamining.
- **Voorwaarden:** de pagina met de feeds zegt dat ze dienen om bezoekers van je eigen site het laatste nieuws te tonen, zonder voorwaarden.
  Het colofon zegt dat overnemen, bewaren of verspreiden van inhoud schriftelijke toestemming van de uitgever vraagt, en houdt de auteurs- en databankrechten voorbehouden.
  Over scrapen of datamining staat niets.
  De twee teksten verschillen dus: de feedpagina nodigt uit om het nieuws te tonen, het colofon vraagt toestemming voor overnemen.
  Wij lezen een kop met een link onder het eerste; geen jurist heeft die afweging getoetst.
- **Meer tonen:** ja, de uitgever vraagt toestemming voor overnemen; we vragen die voor meer dan de standaard (#35).
- **Besluit: nemen.**
  Alle berichten in de feed hebben de club als categorie, en `robots.txt` laat ons de feed lezen.
  De pagina met de feeds nodigt uit om het nieuws te tonen.

### De Telegraaf

- **Domein:** `www.telegraaf.nl`
- **Soort:** nieuws, landelijk dagblad
- **Uitgever:** `mediahuis` (#1711, zie _De Mediahuis-kranten_)
- **Feed:** `https://www.telegraaf.nl/tag/sc-heerenveen/rss/`
  - Werkt: ja, RSS 2.0 met 50 berichten; het nieuwste is van 19 oktober 2026, het oudste van 21 februari 2026.
    Dat is ongeveer anderhalf bericht per week.
  - Over sc Heerenveen: 31 van de 50 noemen Heerenveen in de kop, en 42 in de kop of de intro.
    De categorieën noemen de club niet.
    De andere acht gaan over andere clubs en spelers.
  - Betaalmuur: ja, 8 van de 50 berichten staan erachter.
- **Sportfeeds (#1380):** `https://www.telegraaf.nl/sport/rss/` en `https://www.telegraaf.nl/sport/voetbal/rss/`, met het filter `club`.
  Op 18 november 2026 gaven ze elk een 200 met 50 berichten.
  Een run van de importer gaf voor de eerste 0 `relevant`, 1 `doubtful` en 49 `irrelevant`, en voor de tweede 0 `relevant`, 0 `doubtful` en 50 `irrelevant`; de tagfeed gaf 50 `relevant`.
  Het nieuwste bericht is van 18 november 2026.
- **`robots.txt`:** laat ons de feed toe.
  Het heeft hetzelfde voorbehoud als dat van de Leeuwarder Courant: alle rechten voorbehouden, niet voor tekst- en datamining, scrapen of automatisch verzamelen van gegevens, met verwijzing naar artikel 4 van de richtlijn en naar de voorwaarden.
  Daarnaast weigert het een lijst AI-crawlers bij naam.
- **Voorwaarden:** niet gelezen (zie _De controle_).
- **Meer tonen:** het voorbehoud zegt dat we de inhoud niet mogen hergebruiken; meer dan de standaard kan alleen met toestemming.
- **Besluit: nemen.**
  De feed is het onderwerp "sc Heerenveen" van de krant zelf en de grote meerderheid van de berichten noemt de club; `robots.txt` laat ons de feed lezen.
  Het voorbehoud tegen datamining houdt dat niet tegen.
- **Importer:** leest de feed zonder aanpassing.
  Een lokale run op 24 oktober 2026 bewaarde 50 berichten, waarvan 8 achter de betaalmuur.

### Omrop Fryslân

Al in het register (#258), met het filter `club`.

- **Domein:** `www.omropfryslan.nl`
- **Soort:** nieuws, regionale publieke omroep
- **Feed:** `https://www.omropfryslan.nl/rss/index.xml`
  - Werkt: ja, RSS 2.0 met 50 berichten.
    Op 24 oktober 2026 was het nieuwste van 23 oktober en het oudste van 20 oktober.
    Op 25 oktober 2026 was het nieuwste van 25 oktober (16:23 UTC) en het oudste van 22 oktober (10:10 UTC).
  - Over sc Heerenveen: op 24 oktober 2026 noemden 6 van de 50 Heerenveen in de kop, 3 daarvan ook in de intro.
    Het Friese "Hearrenfean" (en "Feanster") stond op 25 oktober 2026 in geen van de 50 koppen of intro's: de feed is bijna helemaal Nederlandstalig.
  - Betaalmuur: nee; de feed geeft er geen teken van, en de run van 25 oktober bewaarde geen bericht als betaalmuur.
  - Het filter, op 25 oktober 2026: van de 50 berichten kregen 2 de waarde `relevant`, 4 `doubtful` en 44 `irrelevant`.
    De twee `relevant` noemen "sc Heerenveen" in de kop.
    Van de vier `doubtful` noemen er drie alleen "Heerenveen": twee gaan over de plaats, en een is een wedstrijdverslag van de club.
    Het vierde noemt alleen een speler, met zijn volledige naam.
    De projecteigenaar vond de twee clubberichten ten onrechte `doubtful`, en de regels veranderden: "wint" en "verliest" zijn voetbalwoorden, en een volledige naam is genoeg.
    Dezelfde 50 koppen geven met de nieuwe regels 4 `relevant`, 2 `doubtful` en 44 `irrelevant`.
    De twee die `doubtful` blijven, gaan over de plaats.
    Geen bericht over de club staat bij de 44, en geen bericht over iets anders staat bij de `relevant`.
    Met de Friese schrijfwijze en de Friese voetbalwoorden erbij (#270) geven dezelfde 50 koppen dezelfde uitkomst: geen kop veranderde.
    Wat het filter doet, staat in de README van de importer, onder _Het relevantiefilter_.
- **`robots.txt`:** laat ons de feed toe.
  De importer haalde het op 25 oktober 2026 opnieuw op, met zijn eigen user agent.
  De regels voor ons sluiten alleen `/content/`, `/embedded/`, `/data/`, `/inc/`, de paden van de vorm `/*/-`, `/fy/nos/`, `/nl/nos/` en de zoekpagina's; de feed ligt daar niet in.
  Op 24 oktober 2026 zagen we dat een lange lijst crawlers, ook van AI-bedrijven, bij naam is geweigerd en wij er niet bij staan.
  De importer bewaart alleen de regels die voor ons gelden, dus die lijst hebben we op 25 oktober niet opnieuw bekeken.
- **Voorwaarden:** een pagina met voorwaarden of een disclaimer is er niet; alleen een privacyverklaring van Stichting Omrop Fryslân (versie van januari 2019).
  Over automatisch lezen, datamining of hergebruik staat niets.
- **Meer tonen:** de bron zegt er niets over; we vragen toestemming voor meer dan de standaard.
- **Besluit: nemen, met het filter `club`.**
  De feed is het regionieuws van Friesland, de provincie van de club, en sc Heerenveen komt er regelmatig in voor.
  Het filter houdt de rest van de berichten van de site; de twijfelgevallen blijven onzichtbaar en een redacteur vindt ze in het beheer.
  Controle van 25 oktober 2026, met een lokale run van de importer.
- **Importer:** leest de feed zonder aanpassing.
  Een run bewaarde alle 50 berichten, zonder er een over te slaan, en alle tijden waren geldig.

### NOS

Al in het register (#307), met het filter `club`.

- **Domein:** `nos.nl` (de feeds staan op `feeds.nos.nl`)
- **Soort:** nieuws, publieke omroep
- **Feed:** `https://feeds.nos.nl/nosvoetbal`
  - Werkt: ja, RSS 2.0 met 20 berichten.
    Op 26 oktober 2026 was het nieuwste van 26 oktober (09:12 UTC) en het oudste van 24 oktober (17:45 UTC).
    Elk bericht heeft een beschrijving met HTML, een afbeelding (`enclosure`), een `guid` en een tijd met zone.
  - Over sc Heerenveen: op 26 oktober 2026 noemde 1 van de 20 koppen "Heerenveen".
    Een tweede bericht, een samenvatting van de speelronde, noemt alleen in de tekst de voetbalsters van sc Heerenveen.
  - Betaalmuur: nee; de feed geeft er geen teken van, en de run van 26 oktober bewaarde geen bericht als betaalmuur.
  - Het filter, op 26 oktober 2026: van de 20 berichten kreeg 1 de waarde `relevant`, 0 `doubtful` en 19 `irrelevant`.
    Het `relevant` bericht is het wedstrijdverslag van de club.
    Geen bericht over de club staat bij de 19, en geen bericht over iets anders staat bij het `relevant`.
    Het filter kijkt alleen naar de kop: de samenvatting van de speelronde noemt het vrouwenteam alleen in de tekst en valt dus af.
    Dat is hier goed, want de site gaat over het eerste mannenelftal.
    Wat het filter doet, staat in de README van de importer, onder _Het relevantiefilter_.
- **`robots.txt`:** `feeds.nos.nl` heeft er geen (404, ook op 26 oktober 2026 opnieuw met de user agent van de importer), dus alles mag.
  Op `nos.nl` zelf weigert `robots.txt` een lijst crawlers van AI-bedrijven bij naam, en wij staan er niet bij; de importer leest alleen de feed, geen pagina's van `nos.nl`.
- **Voorwaarden** (`over.nos.nl/organisatie/regelgeving/`, sinds kort doorverwezen naar `over.nos.nl/organisatie/algemene-voorwaarden-nos/`), opnieuw gelezen op 26 oktober 2026: bots of AI-systemen mogen niet automatisch data verzamelen, tenzij NOS dat uitdrukkelijk toestaat.
  Content kopiëren, bewerken of verspreiden mag niet zonder toestemming.
  Over RSS-feeds staat er niets.
  De pagina `nos.nl/feeds` somt de feeds op, noemt zelf geen voorwaarden en heeft er alleen een link naar in de voettekst.
  Het voorbehoud tegen automatisch verzamelen is een risico dat geen jurist heeft getoetst.
  Schriftelijk toestemming vragen aan NOS hoort bij #35.
- **Meer tonen:** de voorwaarden vragen toestemming voor kopiëren en verspreiden; we tonen niet meer dan de standaard.
  De beschrijving en de afbeelding in de feed bewaren we niet en tonen we niet.
- **Besluit: nemen, met het filter `club`.**
  De feed gaat over het voetbal in Nederland en daarbuiten, met de Eredivisie als een groot deel, en het filter laat alleen de berichten over de club door.
  NOS biedt de feed zelf aan, en we nemen alleen de kop en de link.
  Zegt NOS dat we moeten stoppen, dan zetten we de bron meteen uit (`enabled` in het register), zoals bij elke bron.
  Controle van 26 oktober 2026, met een lokale run van de importer.
  Op 24 oktober 2026 telden we nog 0 berichten over de club in de feed; die telling was een momentopname van twee dagen.
- **Importer:** leest de feed zonder aanpassing.
  Een run bewaarde alle 20 berichten, zonder er een over te slaan, en alle tijden waren geldig.
  Er bestaat geen kolom voor de beschrijving of de afbeelding, dus de importer bewaart ze niet.

### Algemeen Dagblad

Al in het register (#310), met het filter `club`.

- **Domein:** `www.ad.nl`
- **Soort:** nieuws, landelijk dagblad
- **Uitgever:** `dpg-media`, niet lokaal (#567): een artikel dat ook in De Gelderlander staat, tonen we één keer, bij De Gelderlander
- **Feed:** `https://www.ad.nl/voetbal/rss.xml`
  - Werkt: ja, RSS 2.0 met 30 berichten.
    Op 26 oktober 2026 was het nieuwste van 26 oktober (08:50 UTC) en het oudste van 24 oktober (18:25 UTC).
    Elk bericht heeft een beschrijving, een auteur, een afbeelding (`media:content` met een `media:thumbnail`), een `guid` die de link is en een tijd in GMT.
  - Over sc Heerenveen: op 26 oktober 2026 noemde 1 van de 30 koppen "Heerenveen".
    Op 24 oktober 2026 telden we er nog 0; die telling was een momentopname van een paar dagen.
  - Betaalmuur: ja, 11 van de 30 berichten hebben `<dpp:paid>true</dpp:paid>` (op 24 oktober 2026 waren het 8).
    De rest heeft `false`.
    De importer herkende op 26 oktober 2026 dezelfde 11 berichten als betaalmuur.
  - Het filter, op 26 oktober 2026: van de 30 berichten kreeg 1 de waarde `relevant`, 0 `doubtful` en 29 `irrelevant`.
    Het `relevant` bericht is het wedstrijdverslag van de club (ADO Den Haag tegen sc Heerenveen) en staat niet achter de betaalmuur.
    Geen bericht over de club staat bij de 29, en geen bericht over iets anders staat bij het `relevant`.
    Wat het filter doet, staat in de README van de importer, onder _Het relevantiefilter_.
- **`robots.txt`:** laat ons de feed toe, ook op 26 oktober 2026 opnieuw gelezen met de user agent van de importer.
  De regels voor alle crawlers (`User-agent: *`) sluiten alleen paden als `/auth`, `/zoeken?query=` en `/inloggen?*`.
  Ook pagina's met `webview` of `widget` en adressen met parameters als `utm_source=` of `redirect_url=` zijn gesloten.
  `/voetbal/rss.xml` ligt daar niet in.
  Bovenaan staat een voorbehoud van DPG Media, in het Nederlands en het Engels.
  De auteurs-, naburige en databankrechten zijn voorbehouden.
  De inhoud van de websites en apps is voor persoonlijk, niet-commercieel gebruik.
  Gegevens zoals tekst, afbeeldingen, audio, video of code verzamelen met scraping of een andere geautomatiseerde werkwijze is niet toegestaan.
  Het verwijst naar de gebruiksvoorwaarden van DPG Media (`www.dpgmedia.nl/gebruiksvoorwaarden`).
  Daarna weigert het bijna dertig crawlers van AI-bedrijven en zoekmachines bij naam (`GPTBot`, `CCBot`, `ClaudeBot` en andere), en wij staan er niet bij.
- **Voorwaarden:** twee teksten, door de projecteigenaar op 26 oktober 2026 in een browser gelezen en aan ons doorgegeven.
  Wij konden de pagina's van DPG Media zelf niet openen: `www.dpgmedia.nl/gebruiksvoorwaarden` stuurde ons door naar een toestemmingspagina ("Privacy Gate"), die we niet hebben doorgeklikt.
  - De gebruiksvoorwaarden van DPG Media (`www.dpgmedia.nl/gebruiksvoorwaarden`) beginnen met de zin dat ze alleen gelden voor het gebruik van de websites in een professionele context en voor de zakelijke producten van DPG Media.
    Ze gelden dus waarschijnlijk niet voor een lezer van het AD, en of ze voor de feed gelden, staat er niet.
  - De voorwaarden voor het gebruik van de website van het AD zeggen dat lezers de websites en apps voor privédoeleinden mogen gebruiken.
    Commercieel gebruik is verboden, en dat noemt ook het (gedeeltelijk) overnemen van content.
    Middelen om de websites te doorzoeken of te indexeren, zoals robots en spiders, mogen niet; zoekmachines moeten zich aan `robots.txt` houden.
    Bij overtreding kan DPG Media de toegang weigeren.
  - Over RSS-feeds, koppen of links naar berichten staat in beide teksten niets.
  - De pagina over copyright van het AD (`www.ad.nl/extra/copyright-auteursrechten-ad~a8dc0021`) is niet gelezen.
  - Wij zijn geen bedrijf en verdienen niets, maar een importer is wel een robot, en we nemen een kop en een link over.
    Of de regel over robots een feed bedoelt die DPG Media zelf aanbiedt, is niet duidelijk.
    Dat is het risico dat geen jurist heeft getoetst.
  - We vragen het AD om schriftelijke toestemming (#35).
- **Meer tonen:** het voorbehoud zegt dat we de inhoud niet mogen hergebruiken; we tonen niet meer dan de standaard.
  De beschrijving, de auteur en de afbeeldingen in de feed bewaren we niet en tonen we niet.
- **Besluit: nemen, met het filter `club`.**
  De feed bevat het voetbalnieuws van de krant, met de Eredivisie als een groot deel, en het filter laat alleen de berichten over de club door.
  DPG Media biedt de feed zelf aan, met een eigen teken voor de betaalmuur, en we nemen alleen de kop en de link.
  Het voorbehoud tegen scrapen en geautomatiseerd verzamelen is een risico dat geen jurist heeft getoetst; de projecteigenaar nam het aan bij het goedkeuren van het issue.
  Zegt DPG Media dat we moeten stoppen, dan zetten we de bron meteen uit (`enabled` in het register), zoals bij elke bron.
  Controle van 26 oktober 2026, met een lokale run van de importer.
- **Importer:** leest `<dpp:paid>true</dpp:paid>` als betaalmuur voor deze bron (#310), per domein zoals bij Voetbal International en de Leeuwarder Courant.
  Een run bewaarde alle 30 berichten, zonder er een over te slaan, en alle tijden waren geldig.
  Er bestaat geen kolom voor de beschrijving, de auteur of de afbeeldingen, dus de importer bewaart ze niet.

### ESPN NL

Al in het register (#311), met het filter `club`.

- **Domein:** `www.espn.nl`
- **Soort:** nieuws, voetbalsite van de sportzender ESPN, onderdeel van Disney
- **Feeds:** `https://www.espn.nl/espn/rss/soccer/news` en, sinds 18 november 2026, `https://www.espn.nl/espn/rss/news`, allebei met het filter `club`.
  - De algemene feed: 72 berichten over zes dagen (12 tot 18 november 2026), waarvan 70 over voetbal, 1 over NBA en 1 over NFL.
    Hij had het bericht van 18 november 2026 over de club dat de voetbalfeed miste.
    `/espn/rss/soccer/eredivisie/news` geeft dezelfde feed.
    Dezelfde tijdzone `EST` en dezelfde regel gelden.
    Het filter houdt de berichten over andere sporten weg, want het kijkt alleen naar de kop.
  - De voetbalfeed heeft vier berichten van 17 november 2026 die de algemene feed niet heeft, dus we lezen ze allebei.
    Een bericht in beide feeds heeft dezelfde link en komt één keer in het nieuws.
  - De voetbalfeed: werkt: ja, RSS 2.0 met 25 berichten.
    Op 26 oktober 2026 (10:34 UTC) was het nieuwste van die dag en het oudste van 24 oktober 2026.
    Elk bericht heeft een kop, een beschrijving, een auteur, een link, een `guid` en een tijd.
    De berichten hebben geen afbeelding; alleen de feed zelf heeft een logo.
  - Over sc Heerenveen: 1 van de 25 koppen noemt Heerenveen, het verslag van ADO tegen sc Heerenveen.
  - Betaalmuur: nee; de feed geeft er geen teken van.
  - Het filter, op 26 oktober 2026: van de 25 berichten kreeg 1 de waarde `relevant`, 0 `doubtful` en 24 `irrelevant`.
    Het `relevant` bericht is het wedstrijdverslag van de club.
    Eén bericht gaat over dezelfde wedstrijd vanuit ADO ("ADO beleeft frustrerende avond"), maar noemt de club niet in de kop.
    Het filter kijkt alleen naar de kop, dus dat bericht is `irrelevant`.
    Geen ander bericht van de 24 gaat over de club.
    De lijsten met namen en woorden blijven zoals ze zijn: een bericht over de tegenstander is geen bericht over de club.
- **`robots.txt`** (opnieuw gelezen op 26 oktober 2026, met de user agent van de importer): laat ons de feed toe.
  Voor alle crawlers zijn een aantal paden dicht, waaronder `/espn/now`, maar niet `/espn/rss/` en niet `/voetbal/artikel/`.
  Tien crawlers zijn bij naam helemaal geweigerd, onder meer `GPTBot`, `CCBot` en `anthropic-ai`; wij staan er niet bij.
- **Voorwaarden:** de twee teksten van Disney zeggen niet hetzelfde, en we weten niet welke voor `www.espn.nl` geldt.
  Opnieuw gelezen op 26 oktober 2026.
  - De Nederlandse gebruiksvoorwaarden (`disneytermsofuse.com/dutch-netherlands/`, gedateerd 16 juli 2012) zijn de tekst waar de onderkant van `www.espn.nl` naar linkt.
    De sites zijn alleen voor persoonlijk gebruik, en niets uit de inhoud mag zonder uitdrukkelijke schriftelijke toestemming voor een ander doel worden gebruikt, gereproduceerd of verspreid.
    Zakelijk gebruik en "geautomatiseerd gebruik met hoog volume" zijn verboden.
    Over robots, spiders, scrapen, datamining en RSS staat niets.
    Zo las dit document de voorwaarden tot nu toe.
  - De Engelse _Disney Terms of Use_ voor de Verenigde Staten (`disneytermsofuse.com/english/`, bijgewerkt op 24 mei 2024) noemen ESPN als een van de merken.
    Ze verbieden om de producten van Disney te benaderen, te kopiëren of te halen met een robot, spider, script of andere geautomatiseerde middelen, en noemen datamining en scrapen uitdrukkelijk.
    Alleen openbare zoekmachines zijn uitgezonderd.
    Dit komt overeen met de strengere lezing van de eerdere bronnenverkenning (de notities van 25 oktober 2026): geen robots, spiders of scrapers zonder schriftelijke toestemming.
  - De Nederlandse tekst is van 2012 en de Engelse van 2024.
    De site linkt naar de Nederlandse; de Engelse is voor de Verenigde Staten en noemt ESPN als merk.
    Welke van de twee voor `www.espn.nl` geldt, kunnen we niet vaststellen.
    Onder de strengste lezing doen we dus iets wat Disney niet toestaat.
- **Meer tonen:** hergebruik vraagt schriftelijke toestemming van Disney; we tonen niet meer dan de standaard.
  De beschrijving en de auteur in de feed bewaren we niet en tonen we niet.
- **Besluit: nemen, met het filter `club`.**
  De feed gaat over het voetbal in Nederland en daarbuiten, met de Eredivisie als een groot deel, en het filter laat alleen de berichten over de club door.
  Het voorbehoud van Disney is een risico dat geen jurist heeft getoetst, in beide lezingen.
  We nemen één feed, met hoogstens één verzoek per kwartier, alleen een kop en een link, en zetten de bron meteen uit als Disney erom vraagt.
  De projecteigenaar nam het voorbehoud aan bij het goedkeuren van het issue (26 oktober 2026).
  Schriftelijk toestemming vragen aan Disney hoort bij #35.
  Controle van 26 oktober 2026, met een lokale run van de importer.
  Op 24 oktober 2026 telden we nog 0 berichten over de club in de feed; die telling was een momentopname van twee dagen.
- **De tijd in de feed:** de tijden staan met de zone `EST`, bijvoorbeeld `Mon, 26 Oct 2026 11:26:08 EST`, maar het is de Nederlandse tijd (zomertijd tot 25 oktober 2026 03:00, daarna wintertijd).
  Dit hebben we vastgesteld met de pagina's van vijf berichten (de pagina geeft de tijd in UTC en in Nederlandse tijd) en met twee bekende momenten:

  | Bericht                   | Feed (zone `EST`)       | Pagina, UTC         | Pagina, Nederlandse tijd |
  | ------------------------- | ----------------------- | ------------------- | ------------------------ |
  | Verslag ADO – Heerenveen  | za 24 okt 2026 22:52:27 | 2026-10-24 20:52:26 | 22:52 (zomertijd)        |
  | Dijkhuizen over VVV-Venlo | za 24 okt 2026 19:27:02 | 2026-10-24 17:23:00 | 19:23 (zomertijd)        |
  | FC Twente klopt AZ        | zo 25 okt 2026 22:44:35 | 2026-10-25 20:55:00 | 21:55 (wintertijd)       |
  | Hadj Moussa, de data      | ma 26 okt 2026 07:14:06 | 2026-10-26 06:00:00 | 07:00 (wintertijd)       |
  | Quiñones, Ballon d'Or     | ma 26 okt 2026 11:26:08 | 2026-10-26 08:24:00 | 09:24 (wintertijd)       |
  - De feed loopt gelijk met de klok aan de muur in Nederland: bij het verslag van de wedstrijd zit 1 seconde tussen de feed en de pagina.
    Bij de andere vier is de feed 4 minuten tot ruim 2 uur later dan de pagina, nooit eerder.
    De tijd in de feed lijkt het laatste moment waarop ESPN het bericht aanpaste.
    Het bericht over Quiñones stond enkele minuten later in de feed met 11:35 in plaats van 11:26.
  - Het einde van de wedstrijd: ADO – sc Heerenveen begon op 24 oktober 2026 om 21:00 Nederlandse tijd.
    Het verslag staat in de feed om 22:52, ruim twee uur na de aftrap: twee keer 45 minuten, de rust en de blessuretijd.
  - Letterlijk gelezen is `EST` min vijf uur ten opzichte van UTC.
    Het nieuwste bericht zou dan 16:26 UTC zijn, terwijl de feed om 10:34 UTC werd opgehaald en zelf `lastBuildDate: Mon, 26 Oct 2026 10:34:26 GMT` zegt.
    Als UTC gelezen zou het nieuwste bericht 52 minuten na het ophalen van de feed staan, en het verslag van de wedstrijd om 00:52 Nederlandse tijd, ruim twee uur na het einde.
  - De overgang naar wintertijd (25 oktober 2026, 03:00) zit in de feed: de berichten van zondag horen bij wintertijd.
    Met zomertijd gelezen zou het bericht van FC Twente (feed 22:44) om 20:44 UTC staan, vóór de publicatie op de pagina (20:55 UTC).

- **Importer:** leest de feed met één aanpassing, de tijd.
  Voor het domein `www.espn.nl` geldt `EST` als `Europe/Amsterdam` (`timeRules` in `apps/importer/src/read-feed.ts`).
  Voor andere feeds leest de importer `EST` nog steeds niet, dus daar geldt het moment waarop we het bericht voor het eerst zagen.
  Een run bewaarde alle 25 berichten, zonder er een over te slaan, en alle 25 tijden waren geldig.
  Er bestaat geen kolom voor de beschrijving, de auteur of het logo, dus de importer bewaart ze niet.
  ESPN zet de tijd van een bericht vooruit als het dat aanpast.
  Daarom bewaart de importer van een bekend bericht de vroegste tijd: de bewaarde of die uit de feed (`earliestTimeSources` in `apps/importer/src/read-feed.ts`, #2081).
  Een eerdere tijd uit de feed neemt hij over, een latere niet.
  Zo blijft een aangepast bericht op zijn plek in het nieuws.
  Kop, link en relevantie volgen de feed wel.

### De Gelderlander

Al in het register (#561), met het filter `club`.

- **Domein:** `www.gelderlander.nl`
- **Soort:** nieuws, regionaal dagblad voor Gelderland, van DPG Media (net als het Algemeen Dagblad)
- **Uitgever:** `dpg-media`, lokaal (#567): een artikel dat ook in het Algemeen Dagblad staat, tonen we één keer, bij De Gelderlander
- **Feed:** `https://www.gelderlander.nl/sport/rss.xml`
  - Er is geen feed van de hele krant: `/rss.xml` bestaat niet (404).
    We nemen daarom de feed van de sport.
  - Werkt: ja, RSS 2.0 met 30 berichten.
    Op 1 november 2026 was het nieuwste van die dag (11:31 UTC) en het oudste van 31 oktober 2026 (14:49 UTC).
    Elk bericht heeft een beschrijving, een auteur, een afbeelding (`media:content` met een `media:thumbnail`), een `guid` die de link is en een tijd in GMT.
    De feed zelf heeft ook een logo.
  - Over sc Heerenveen: op 1 november 2026 noemden 2 van de 30 koppen "Heerenveen", beide over de wedstrijd tegen N.E.C.
    Een derde bericht noemt Heerenveen alleen in de beschrijving, bij een bericht over Thialf en de ijshockeyclub Nijmegen Devils.
    Het filter kijkt alleen naar de kop.
    De feed is het sportnieuws van de regio: schaatsen, ijshockey, de wereldtop van het voetbal en de Formule 1.
    Een kop over N.E.C., Go Ahead Eagles of De Treffers (Groesbeek, bij Nijmegen), de clubs bij de krant in de buurt, telt rond een wedstrijd tegen hen mee (#315).
    De regel geldt voor elke feed op `club`, niet alleen voor deze, en er is geen lijst met clubs per bron.
    De bekerwedstrijd tegen De Treffers staat op Wikipedia als "1–3 december 2026" (gelezen op 2 november 2026), en de importer bewaart de eerste dag.
    "De treffers van Napoli, Koopmeiners en Lang" gaat over doelpunten en telt niet: de zin "de treffers van" staat in `namesakeClubs` (#644).
  - Betaalmuur: ja, 9 van de 30 berichten hebben `<dpp:paid>true</dpp:paid>`, de rest `false`.
    De importer herkende dezelfde 9 berichten als betaalmuur.
  - Het filter, op 1 november 2026: van de 30 berichten kreeg 2 de waarde `relevant`, 0 `doubtful` en 28 `irrelevant`.
    De twee `relevant` berichten zijn de verslagen van N.E.C. – sc Heerenveen.
    Geen bericht over de club staat bij de 28, en geen bericht over iets anders staat bij de twee.
    De koppen over Thialf en Nijmegen Devils zijn `irrelevant`, ook de kop over Nijmegen Devils in Thialf.
    De lijsten met namen en woorden hoefden niet te veranderen.
    De tabel met wedstrijden van onze lokale database had die dag alleen de wedstrijden uit de seed met verzonnen tegenstanders, want de wedstrijden van Wikipedia werden vastgehouden (zie de waarschuwing in de run).
    Het filter had dus geen tegenstander om op te letten; wat het met N.E.C. en Go Ahead Eagles doet rond een wedstrijd, tonen de tests met een verzonnen feed (zie _Importer_).
    Wat het filter doet, staat in de README van de importer, onder _Het relevantiefilter_.
- **`robots.txt`:** laat ons de feed toe, op 1 november 2026 gelezen met de user agent van de importer.
  Het is dezelfde tekst als bij het Algemeen Dagblad: bovenaan het voorbehoud van DPG Media, in het Nederlands en het Engels, en daarna de regels.
  De regels voor alle crawlers sluiten alleen `/*webview`, `/auth`, `/*widget*`, een paar adressen met parameters als `utm_source=` of `redirect_url=`, en `/zoeken?query=` en `/inloggen?*`.
  `/sport/rss.xml` ligt daar niet in.
  Bijna dertig crawlers van AI-bedrijven en zoekmachines zijn bij naam geweigerd (`GPTBot`, `CCBot`, `ClaudeBot` en andere), en wij staan er niet bij.
  Het voorbehoud zegt dat de auteurs-, naburige en databankrechten zijn voorbehouden, dat de inhoud voor persoonlijk, niet-commercieel gebruik is, en dat gegevens zoals tekst, afbeeldingen, audio, video of code verzamelen met scraping of een andere geautomatiseerde werkwijze niet is toegestaan.
  Het verwijst naar de gebruiksvoorwaarden van DPG Media (`www.dpgmedia.nl/gebruiksvoorwaarden`).
- **Voorwaarden:** niet gelezen.
  Op 1 november 2026 stuurden `www.dpgmedia.nl/gebruiksvoorwaarden` en de pagina over copyright van de krant (`www.gelderlander.nl/extra/copyright`) ons door naar een toestemmingspagina ("Privacy Gate"), die we niet hebben doorgeklikt.
  Over de voorwaarden van De Gelderlander zelf weten we dus niets, en we gaan er niet van uit dat ze gelijk zijn aan die van het Algemeen Dagblad.
  De twee teksten van DPG Media die de projecteigenaar op 26 oktober 2026 las (zie bij het Algemeen Dagblad) gelden voor de sites van het AD, en over RSS-feeds, koppen of links staat daarin niets.
  Het risico is hetzelfde als bij het AD: een importer is een robot, en we nemen een kop en een link over.
  Geen jurist heeft het getoetst.
  We vragen De Gelderlander niet los om toestemming; schriftelijke toestemming vragen aan DPG Media hoort bij het AD (#35).
- **Meer tonen:** het voorbehoud zegt dat we de inhoud niet mogen hergebruiken; we tonen niet meer dan de standaard.
  De beschrijving, de auteur, de afbeeldingen en het logo in de feed bewaren we niet en tonen we niet.
- **Besluit: nemen, met het filter `club`.**
  De feed is het sportnieuws van de regio, dus het filter laat alleen de berichten over de club door en, rond een wedstrijd, die over de tegenstander.
  De krant staat dicht bij N.E.C., Go Ahead Eagles en De Treffers, dus we verwachten daar de meeste koppen over de tegenstander.
  DPG Media biedt de feed zelf aan, met een eigen teken voor de betaalmuur, en we nemen alleen de kop en de link.
  Het voorbehoud tegen scrapen en geautomatiseerd verzamelen is een risico dat geen jurist heeft getoetst; de projecteigenaar nam het aan bij het goedkeuren van het issue (1 november 2026).
  Zegt DPG Media dat we moeten stoppen, dan zetten we de bron meteen uit (`enabled` in het register), zoals bij elke bron.
  Controle van 1 november 2026, met een lokale run van de importer.
- **Importer:** leest `<dpp:paid>true</dpp:paid>` als betaalmuur voor deze bron, met dezelfde regel als bij het Algemeen Dagblad (`paywallNamespaces` in `apps/importer/src/read-feed.ts`): alleen het domein is erbij gekomen.
  Een run op 1 november 2026 bewaarde alle 30 berichten, zonder er een over te slaan, en alle tijden waren geldig.
  Er bestaat geen kolom voor de beschrijving, de auteur, de afbeelding of het logo, dus de importer bewaart ze niet.
  De tests (`import-feeds.test.ts`, "importing the sport feed of De Gelderlander, the way the register has it") lezen een verzonnen feed op een `.test`-domein.
  Een kop over N.E.C. is daarin `relevant` in de dagen rond een wedstrijd tegen N.E.C. en daarbuiten niet; hetzelfde geldt voor Go Ahead Eagles.
  Een kop over Thialf of Nijmegen Devils is nooit `relevant`, en een kop die Heerenveen noemt, is het wel.

### Rijnmond

Al in het register (#562), met de feed van de sport en het filter `club`.
De feed van het regionieuws blijft afgewezen (zie onder).

- **Domein:** `www.rijnmond.nl`
- **Soort:** nieuws, regionale publieke omroep van Rotterdam en omgeving
- **Feed die we nemen:** `https://www.rijnmond.nl/rss/sport.xml`
  - Werkt: ja, RSS 2.0 met 50 berichten, de tijden in GMT.
    Op 1 november 2026 was het nieuwste bericht van 31 oktober 2026 en het oudste van 18 oktober 2026.
  - Over sc Heerenveen: geen enkel bericht in de kop.
    Van de 50 koppen noemen er 32 Feyenoord, vier Sparta, vier Excelsior en twee Ajax.
    Daarom gaat deze bron niet om de club zelf, maar om de Rotterdamse tegenstanders: een kop over Feyenoord, Sparta of Excelsior telt als `relevant` vanaf de dag nadat beide clubs hun vorige wedstrijd speelden tot 3 dagen na een wedstrijd tegen die club (#315), en op de andere dagen niet.
    Een kop over twee clubs tegelijk, zoals een Rotterdamse derby, is een andere wedstrijd en telt niet.
    "Sparta Praag" is een andere club dan Sparta Rotterdam en telt niet (`namesakeClubs` in `apps/importer/src/relevance-terms.ts`).
  - Betaalmuur: nee; de feed geeft er geen teken van.
  - Het filter, in een run van 1 november 2026: van de 50 berichten bewaarde de import er 50 en sloeg er 0 over; 0 kregen de waarde `relevant`, 0 `doubtful` en 50 `irrelevant`.
    Dat klopt: de lokale database had geen wedstrijd tegen een Rotterdamse club (de eerstvolgende is Feyenoord op 8 november 2026), en geen kop gaat over sc Heerenveen.
    Met de koppen van die run, nagerekend op de eigen computer alsof er een wedstrijd was, zijn 19 van de 50 `relevant` in de week rond een wedstrijd tegen Feyenoord, 0 rond een wedstrijd tegen Sparta en 1 rond een wedstrijd tegen Excelsior.
    De vier koppen over Sparta noemen alle ook een andere club, zoals Ajax of Fortuna Sittard, en horen dan bij een andere wedstrijd.
- **Feed die we niet nemen:** `https://www.rijnmond.nl/rss/index.xml`, het regionieuws.
  Op 24 oktober 2026 telden we 50 berichten, het nieuwste van 23 oktober 2026, en geen enkel bericht ging over sc Heerenveen.
  In dezelfde week had het regionieuws geen enkel bericht over sport.
  Deze feed staat niet in het register.
- **`robots.txt`:** laat ons de feed toe; alleen een paar crawlers zijn bij naam geweigerd, wij niet.
- **Voorwaarden** (disclaimer, zonder datum, gelezen op 24 oktober 2026): koppen mogen via de RSS-feed en ongewijzigd worden overgenomen.
  Kopiëren of publiceren van de rest vraagt vooraf schriftelijke toestemming.
  Over datamining staat niets.
- **Meer tonen:** toestemming nodig; we tonen niet meer dan de standaard.
  De beschrijving, de auteur, de afbeeldingen en het logo in de feed bewaren we niet.
- **Besluit: nemen na het relevantiefilter.**
  De sportfeed is een andere feed dan het regionieuws dat we op 24 oktober 2026 afwezen, en sinds #315 laat het filter een kop over de tegenstander door in de dagen rond een wedstrijd.
  Zo toont de site wat de regionale omroep schrijft over de Rotterdamse tegenstander, en buiten die dagen niets van deze bron.
  De projecteigenaar vroeg om deze bron en keurde het issue goed (1 november 2026).
- **Importer:** leest de feed zonder nieuwe code, met het filter `club`.
  Er is één aanpassing aan het filter: "Sparta Praag" telt niet als Sparta Rotterdam.
  De test met een verzonnen feed staat in `apps/importer/src/import-feeds.test.ts` ("importing the sports feed of Rijnmond, the way the register has it").

### RTV Noord

Al in het register (#1004), met de feed van de sport en het filter `club`.
Op 24 oktober 2026 stond de bron hier onder "Afwijzen", om de feed van het regionieuws (`https://www.rtvnoord.nl/rss/index.xml`): geen enkel van de 50 berichten ging over sc Heerenveen.
Die feed blijft afgewezen en staat niet in het register.

- **Domein:** `www.rtvnoord.nl`
- **Soort:** nieuws, regionale publieke omroep van Groningen en Drenthe
- **Feed die we nemen:** `https://www.rtvnoord.nl/rss/sport.xml`
  - Werkt: ja, RSS 2.0 met 50 berichten, de tijden in GMT.
    Op 9 november 2026 was het nieuwste bericht van 9 november 2026 en het oudste van 18 oktober 2026.
  - Over sc Heerenveen: geen enkele kop; drie intro's noemen Heerenveen, alle drie over het schaatsen (Thialf).
    De berichten over FC Groningen (de podcast De Koffiecorner, de uitslagen) staan er wel in.
    Daarom gaat deze bron niet om de club zelf, maar om de tegenstander: een kop over FC Groningen telt als `relevant` vanaf de dag nadat beide clubs hun vorige wedstrijd speelden tot 3 dagen na een wedstrijd tegen hen (#315), en op de andere dagen niet.
    Een kop over schaatsen in Heerenveen is niet `relevant`: het filter geeft hem de waarde `doubtful`, die niet getoond wordt.
  - Betaalmuur: nee; de feed geeft er geen teken van.
  - Het filter, in een run van 9 november 2026: van de 50 berichten bewaarde de import er 50 en sloeg er 0 over; 0 kregen de waarde `relevant`, 0 `doubtful` en 50 `irrelevant`.
    Dat klopt: de lokale database had geen wedstrijd tegen FC Groningen in de buurt (de eerstvolgende is op 21 november 2026), en geen kop gaat over sc Heerenveen.
    De tijden klopten: het nieuwste bericht staat als 15:49:30 UTC, zoals de feed het in GMT schrijft.
- **`robots.txt`:** laat ons de feed toe; een lange lijst crawlers, ook van AI-bedrijven, is bij naam geweigerd, wij niet.
- **Voorwaarden:** er is geen pagina met voorwaarden, alleen een privacyverklaring van Stichting RTV Noord.
  Over automatisch lezen, datamining of hergebruik staat niets.
- **Meer tonen:** toestemming nodig; we tonen niet meer dan de standaard.
  De beschrijving en de afbeelding in de feed bewaren we niet.
- **Besluit: nemen na het relevantiefilter.**
  De sportfeed is een andere feed dan het regionieuws dat we op 24 oktober 2026 afwezen, en rond de wedstrijden tegen FC Groningen levert hij koppen op.
  De projecteigenaar vroeg om deze bron en keurde het issue goed (9 november 2026).
- **Importer:** leest de feed zonder nieuwe code, met het filter `club`.
  De test met een verzonnen feed staat in `apps/importer/src/import-feeds.test.ts` ("importing RTV Noord and OOG Groningen, the way the register has them").

### OOG Groningen

Al in het register (#1004), met twee feeds.

- **Domein:** `www.oogtv.nl` (`oogtv.nl` verwijst door naar `www`)
- **Soort:** nieuws, lokale omroep van de stad Groningen
- **Feed van sc Heerenveen die we nemen:** `https://www.oogtv.nl/tag/sc-heerenveen/feed/`
  - Werkt: ja, WordPress, RSS 2.0 met 10 berichten, van maart 2023 tot januari 2026, bijna alle over de derby en de rellen eromheen.
  - Het is een gewone feed: alles erin gaat over de club.
  - Betaalmuur: nee; de feed geeft er geen teken van.
  - Een run van 9 november 2026 bewaarde 10 berichten en sloeg er 0 over; alle 10 kregen de waarde `relevant`.
- **Feed van FC Groningen die we nemen, met het filter `club`:** `https://www.oogtv.nl/tag/fc-groningen/feed/`
  - Werkt: ja, 10 berichten van 30 oktober tot 8 november 2026.
  - Het filter werkt zoals bij RTV Noord: een kop over FC Groningen is `relevant` vanaf de dag nadat beide clubs hun vorige wedstrijd speelden tot 3 dagen na een wedstrijd tegen hen.
  - Een run van 9 november 2026 bewaarde 10 berichten en sloeg er 0 over; 0 kregen de waarde `relevant`, 0 `doubtful` en 10 `irrelevant`, want er was geen wedstrijd tegen FC Groningen in de buurt.
- **Feed die we niet nemen:** `https://www.oogtv.nl/feed/`, de hoofdfeed.
  Hij heeft 10 berichten en geen enkel met Heerenveen in de kop.
- **Tijden:** de feed schrijft ze als `+0000`; de importer leest ze zoals ze zijn.
- **Links:** de links in de feed hebben `utm_`-tags (`utm_source=rss` en meer).
  De adapter haalt ze van elke link af: we bewaren niet hoe een bezoeker bij een pagina kwam.
- **`robots.txt`:** laat ons de feeds toe; alleen `/cgi-bin/`, `/wp-admin/` en `/xmlrpc.php` zijn geweigerd.
- **Voorwaarden** (disclaimer, zonder datum, gelezen op 9 november 2026): gebruiksvoorwaarden voor de bezoeker, met een regel over aansprakelijkheid en een uitleg over cookies.
  Over automatisch lezen, datamining of het overnemen van koppen staat niets.
- **Meer tonen:** de bron zegt er niets over; we vragen toestemming voor meer dan de standaard.
  De beschrijving, de auteur en de tekst in de feed bewaren we niet.
- **Besluit: nemen**, de feed van sc Heerenveen als gewone feed en de feed van FC Groningen na het relevantiefilter.
  Het volume van de eerste is laag (een paar berichten per jaar), maar goed gemikt.
  De projecteigenaar vroeg om deze bron en keurde het issue goed (9 november 2026).
- **Importer:** leest beide feeds met één nieuwe regel: de `utm_`-tags gaan van de link af.
  De tests staan in `apps/importer/src/import-feeds.test.ts` (zie bij RTV Noord) en `apps/importer/src/read-feed.test.ts`.

### L1 Nieuws

Al in het register (#1705), met de feed van de sport en het filter `club`.
Op de site heet de bron "L1 Nieuws.nl".
Op 24 oktober 2026 stond de bron hier onder "Afwijzen": geen van de 50 berichten in de sportfeed ging toen over sc Heerenveen.

- **Domein:** `www.l1nieuws.nl`
- **Soort:** nieuws, regionale publieke omroep van Limburg
- **Feed die we nemen:** `https://www.l1nieuws.nl/rss/sport.xml`
  - Werkt: ja, RSS 2.0 met 50 berichten, de tijden in GMT.
    Op 27 november 2026 was het nieuwste bericht van 27 november 2026 en het oudste van 7 november 2026.
  - Over sc Heerenveen: geen enkele kop noemt Heerenveen; één intro doet dat, die van een [interview met Levi Smans](https://www.l1nieuws.nl/sport/3275474/het-fries-volkslied-geeft-hertenaar-levi-smans-kippenvel-maar-hij-weet-waar-hij-zijn-toekomst-ziet) van 21 november 2026.
  - Betaalmuur: nee; de feed geeft er geen teken van.
  - Het filter, in een run van 27 november 2026: van de 50 berichten bewaarde de import er 50 en sloeg er 0 over; 1 kreeg de waarde `relevant`, 0 `doubtful` en 49 `irrelevant`.
    Het ene bericht is het interview met Smans; de naam van de speler laat het door.
    De tijden klopten met de feed.
- **`robots.txt`:** laat ons de feed toe (op 27 november 2026 gelezen, met onze user agent); een lange lijst crawlers is bij naam geweigerd, wij niet.
- **Voorwaarden** (disclaimer en pagina over feeds, gelezen in oktober 2026): de feeds mogen niet voor commerciële doeleinden worden gebruikt.
  Wie ze gebruikt, noemt "L1 Nieuws.nl" als bron, linkt elke kop naar het bericht en past niets aan.
  L1 kan het gebruik stoppen.
  Over datamining staat niets.
- **Meer tonen:** de feeds staan een kop met een link toe; meer vraagt toestemming.
  De beschrijving en de afbeelding in de feed bewaren we niet.
- **Besluit: nemen na het relevantiefilter.**
  Op 27 november 2026 besloten: L1 schrijft soms een eigen verhaal over een speler van sc Heerenveen uit Limburg, en dat misten we.
  De opbrengst is klein, ongeveer één of twee berichten per maand, maar een extra feed kost weinig, en het filter houdt de rest van de site.
- **Importer:** leest de feed zonder nieuwe code, met het filter `club`.
  De test met een verzonnen feed staat in `apps/importer/src/import-feeds.test.ts` ("importing the sports feed of L1 Nieuws, the way the register has it").

### Dagblad van het Noorden

- **Domein:** `www.dvhn.nl`
- **Soort:** nieuws, regionaal dagblad van Groningen en Drenthe
- **Uitgever:** Mediahuis, net als de Leeuwarder Courant en De Telegraaf; `publisher` `mediahuis` (zie _De Mediahuis-kranten_).
- **Feeds:** met het filter `club`
  - `https://www.dvhn.nl/sport/rss/`: een 200 met 50 berichten.
  - `https://www.dvhn.nl/sport/fc-groningen/rss/`: een 200 met 50 berichten.
  - Een feed over alleen de club bestaat niet: `/sport/sc-heerenveen/rss/` geeft een 404.
  - Gemeten op 18 november 2026, met één run van de importer op een lege database:
    `/sport/rss/`: 50 berichten gelezen, 1 `relevant`, 0 `doubtful` en 49 `irrelevant`; de importer sloeg niets over.
    `/sport/fc-groningen/rss/`: 50 berichten gelezen, 1 `relevant`, 0 `doubtful` en 49 `irrelevant`; de importer sloeg niets over.
    Het nieuwste bericht van de bron is van 17 november 2026; 56 van de 95 bewaarde berichten staan achter de betaalmuur (`<premium>`).
  - De rubriek over FC Groningen gaat vooral over die club; wat er over sc Heerenveen in staat, is nieuws rond een wedstrijd tegen Groningen.
  - Daarom komt er van deze krant weinig of niets op de site tot een bericht het filter haalt.
- **`robots.txt`:** laat ons de feed toe, op 18 november 2026 gelezen met onze user agent.
  Het is hetzelfde sjabloon als dat van de Leeuwarder Courant: het voorbehoud tegen tekst- en datamining staat als commentaar, `user-agent: *` heeft `Allow: /`, en alleen genoemde AI-crawlers zijn geweigerd.
- **Voorwaarden:** niet gelezen (zie _De controle_).
- **Meer tonen:** toestemming nodig; we tonen de kop, de link en de bronnaam.
- **Besluit: nemen.**
  De feeds zijn open en `robots.txt` weert ons niet.
  Het filter laat alleen berichten over de club door.
  Dit vervangt het besluit van 9 november 2026 om het Dagblad van het Noorden af te wijzen: de 403's kwamen van adressen die niet bestaan (`/rss.xml` en dergelijke).

### Friesch Dagblad

- **Domein:** `www.frieschdagblad.nl`
- **Soort:** nieuws, regionaal dagblad voor Friesland
- **Uitgever:** Mediahuis, net als de Leeuwarder Courant en De Telegraaf; `publisher` `mediahuis` (zie _De Mediahuis-kranten_).
- **Feed:** `https://www.frieschdagblad.nl/sport/rss/`, met het filter `club`
  - Werkt: ja, RSS 2.0 met 50 berichten; dezelfde opbouw als de feeds van de Leeuwarder Courant.
  - Een feed over alleen de club bestaat niet: `/sport/sc-heerenveen/rss/` geeft een 404.
  - Gemeten op 18 november 2026, met één run van de importer op een lege database:
    `/sport/rss/`: 50 berichten gelezen, 0 `relevant`, 1 `doubtful` en 49 `irrelevant`; de importer sloeg niets over.
    Het nieuwste bericht van de bron is van 17 oktober 2026; 25 van de 50 bewaarde berichten staan achter de betaalmuur (`<premium>`).
  - Daarom komt er van deze krant weinig of niets op de site tot een bericht het filter haalt.
- **`robots.txt`:** laat ons de feed toe, op 18 november 2026 gelezen met onze user agent.
  Het is hetzelfde sjabloon als dat van de Leeuwarder Courant: het voorbehoud tegen tekst- en datamining staat als commentaar, `user-agent: *` heeft `Allow: /`, en alleen genoemde AI-crawlers zijn geweigerd.
- **Voorwaarden:** niet gelezen (zie _De controle_).
- **Meer tonen:** toestemming nodig; we tonen de kop, de link en de bronnaam.
- **Besluit: nemen.**
  De feeds zijn open en `robots.txt` weert ons niet.
  Het filter laat alleen berichten over de club door.
  Het nieuwste bericht is van 17 oktober 2026; de feed levert dus nu niets.

### De Limburger

- **Domein:** `www.limburger.nl`
- **Soort:** nieuws, regionaal dagblad voor Limburg
- **Uitgever:** Mediahuis, net als de Leeuwarder Courant en De Telegraaf; `publisher` `mediahuis` (zie _De Mediahuis-kranten_).
- **Feeds:** met het filter `club`
  - `https://www.limburger.nl/sport/rss/`: een 200 met 39 berichten.
  - `https://www.limburger.nl/sport/voetbal/rss/`: een 200 met 50 berichten.
  - Een feed over alleen de club bestaat niet: `/sport/sc-heerenveen/rss/` geeft een 404.
  - Gemeten op 18 november 2026, met één run van de importer op een lege database:
    `/sport/rss/`: 39 berichten gelezen, 0 `relevant`, 0 `doubtful` en 39 `irrelevant`; de importer sloeg niets over.
    `/sport/voetbal/rss/`: 50 berichten gelezen, 0 `relevant`, 0 `doubtful` en 50 `irrelevant`; de importer sloeg niets over.
    Het nieuwste bericht van de bron is van 18 november 2026; 54 van de 64 bewaarde berichten staan achter de betaalmuur (`<premium>`).
  - Geen bericht gaat over sc Heerenveen; de feeds leveren pas iets bij een bericht dat het filter herkent.
  - Daarom komt er van deze krant weinig of niets op de site tot een bericht het filter haalt.
- **`robots.txt`:** laat ons de feed toe, op 18 november 2026 gelezen met onze user agent.
  Het is hetzelfde sjabloon als dat van de Leeuwarder Courant: het voorbehoud tegen tekst- en datamining staat als commentaar, `user-agent: *` heeft `Allow: /`, en alleen genoemde AI-crawlers zijn geweigerd.
- **Voorwaarden:** niet gelezen (zie _De controle_).
- **Meer tonen:** toestemming nodig; we tonen de kop, de link en de bronnaam.
- **Besluit: nemen.**
  De feeds zijn open en `robots.txt` weert ons niet.
  Het filter laat alleen berichten over de club door.

### Noordhollands Dagblad

- **Domein:** `www.noordhollandsdagblad.nl`
- **Soort:** nieuws, regionaal dagblad voor Noord-Holland
- **Uitgever:** Mediahuis, net als de Leeuwarder Courant en De Telegraaf; `publisher` `mediahuis` (zie _De Mediahuis-kranten_).
- **Feeds:** met het filter `club`
  - `https://www.noordhollandsdagblad.nl/sport/rss/`: een 200 met 50 berichten.
  - `https://www.noordhollandsdagblad.nl/sport/az/rss/`: een 200 met 50 berichten.
  - Een feed over alleen de club bestaat niet: `/sport/sc-heerenveen/rss/` geeft een 404.
  - Gemeten op 18 november 2026, met één run van de importer op een lege database:
    `/sport/rss/`: 50 berichten gelezen, 0 `relevant`, 0 `doubtful` en 50 `irrelevant`; de importer sloeg niets over.
    `/sport/az/rss/`: 50 berichten gelezen, 1 `relevant`, 0 `doubtful` en 49 `irrelevant`; de importer sloeg niets over.
    Het nieuwste bericht van de bron is van 18 november 2026; 54 van de 98 bewaarde berichten staan achter de betaalmuur (`<premium>`).
  - De rubriek over AZ gaat over die club; het ene bericht dat het filter doorlaat, noemt een oud-speler van sc Heerenveen.
  - Daarom komt er van deze krant weinig of niets op de site tot een bericht het filter haalt.
- **`robots.txt`:** laat ons de feed toe, op 18 november 2026 gelezen met onze user agent.
  Het is hetzelfde sjabloon als dat van de Leeuwarder Courant: het voorbehoud tegen tekst- en datamining staat als commentaar, `user-agent: *` heeft `Allow: /`, en alleen genoemde AI-crawlers zijn geweigerd.
- **Voorwaarden:** niet gelezen (zie _De controle_).
- **Meer tonen:** toestemming nodig; we tonen de kop, de link en de bronnaam.
- **Besluit: nemen.**
  De feeds zijn open en `robots.txt` weert ons niet.
  Het filter laat alleen berichten over de club door.

### De Gooi- en Eemlander

- **Domein:** `www.gooieneemlander.nl`
- **Soort:** nieuws, regionaal dagblad voor het Gooi en Eemland
- **Uitgever:** Mediahuis, net als de Leeuwarder Courant en De Telegraaf; `publisher` `mediahuis` (zie _De Mediahuis-kranten_).
- **Feed:** `https://www.gooieneemlander.nl/sport/rss/`, met het filter `club`
  - Werkt: ja, RSS 2.0 met 50 berichten; dezelfde opbouw als de feeds van de Leeuwarder Courant.
  - Een feed over alleen de club bestaat niet: `/sport/sc-heerenveen/rss/` geeft een 404.
  - Gemeten op 18 november 2026, met één run van de importer op een lege database:
    `/sport/rss/`: 50 berichten gelezen, 0 `relevant`, 0 `doubtful` en 50 `irrelevant`; de importer sloeg niets over.
    Het nieuwste bericht van de bron is van 18 november 2026; 28 van de 50 bewaarde berichten staan achter de betaalmuur (`<premium>`).
  - Daarom komt er van deze krant weinig of niets op de site tot een bericht het filter haalt.
- **`robots.txt`:** laat ons de feed toe, op 18 november 2026 gelezen met onze user agent.
  Het is hetzelfde sjabloon als dat van de Leeuwarder Courant: het voorbehoud tegen tekst- en datamining staat als commentaar, `user-agent: *` heeft `Allow: /`, en alleen genoemde AI-crawlers zijn geweigerd.
- **Voorwaarden:** niet gelezen (zie _De controle_).
- **Meer tonen:** toestemming nodig; we tonen de kop, de link en de bronnaam.
- **Besluit: nemen.**
  De feeds zijn open en `robots.txt` weert ons niet.
  Het filter laat alleen berichten over de club door.

### Haarlems Dagblad

- **Domein:** `www.haarlemsdagblad.nl`
- **Soort:** nieuws, regionaal dagblad voor Haarlem en omstreken
- **Uitgever:** Mediahuis, net als de Leeuwarder Courant en De Telegraaf; `publisher` `mediahuis` (zie _De Mediahuis-kranten_).
- **Feed:** `https://www.haarlemsdagblad.nl/sport/rss/`, met het filter `club`
  - Werkt: ja, RSS 2.0 met 50 berichten; dezelfde opbouw als de feeds van de Leeuwarder Courant.
  - Een feed over alleen de club bestaat niet: `/sport/sc-heerenveen/rss/` geeft een 404.
  - Gemeten op 18 november 2026, met één run van de importer op een lege database:
    `/sport/rss/`: 50 berichten gelezen, 0 `relevant`, 0 `doubtful` en 50 `irrelevant`; de importer sloeg niets over.
    Het nieuwste bericht van de bron is van 18 november 2026; 29 van de 50 bewaarde berichten staan achter de betaalmuur (`<premium>`).
  - Daarom komt er van deze krant weinig of niets op de site tot een bericht het filter haalt.
- **`robots.txt`:** laat ons de feed toe, op 18 november 2026 gelezen met onze user agent.
  Het is hetzelfde sjabloon als dat van de Leeuwarder Courant: het voorbehoud tegen tekst- en datamining staat als commentaar, `user-agent: *` heeft `Allow: /`, en alleen genoemde AI-crawlers zijn geweigerd.
- **Voorwaarden:** niet gelezen (zie _De controle_).
- **Meer tonen:** toestemming nodig; we tonen de kop, de link en de bronnaam.
- **Besluit: nemen.**
  De feeds zijn open en `robots.txt` weert ons niet.
  Het filter laat alleen berichten over de club door.

### Leidsch Dagblad

- **Domein:** `www.leidschdagblad.nl`
- **Soort:** nieuws, regionaal dagblad voor Leiden en omstreken
- **Uitgever:** Mediahuis, net als de Leeuwarder Courant en De Telegraaf; `publisher` `mediahuis` (zie _De Mediahuis-kranten_).
- **Feed:** `https://www.leidschdagblad.nl/sport/rss/`, met het filter `club`
  - Werkt: ja, RSS 2.0 met 50 berichten; dezelfde opbouw als de feeds van de Leeuwarder Courant.
  - Een feed over alleen de club bestaat niet: `/sport/sc-heerenveen/rss/` geeft een 404.
  - Gemeten op 18 november 2026, met één run van de importer op een lege database:
    `/sport/rss/`: 50 berichten gelezen, 0 `relevant`, 0 `doubtful` en 50 `irrelevant`; de importer sloeg niets over.
    Het nieuwste bericht van de bron is van 18 november 2026; 30 van de 50 bewaarde berichten staan achter de betaalmuur (`<premium>`).
  - Daarom komt er van deze krant weinig of niets op de site tot een bericht het filter haalt.
- **`robots.txt`:** laat ons de feed toe, op 18 november 2026 gelezen met onze user agent.
  Het is hetzelfde sjabloon als dat van de Leeuwarder Courant: het voorbehoud tegen tekst- en datamining staat als commentaar, `user-agent: *` heeft `Allow: /`, en alleen genoemde AI-crawlers zijn geweigerd.
- **Voorwaarden:** niet gelezen (zie _De controle_).
- **Meer tonen:** toestemming nodig; we tonen de kop, de link en de bronnaam.
- **Besluit: nemen.**
  De feeds zijn open en `robots.txt` weert ons niet.
  Het filter laat alleen berichten over de club door.

### IJmuider Courant

- **Domein:** `www.ijmuidercourant.nl`
- **Soort:** nieuws, regionaal dagblad voor IJmuiden en omstreken
- **Uitgever:** Mediahuis, net als de Leeuwarder Courant en De Telegraaf; `publisher` `mediahuis` (zie _De Mediahuis-kranten_).
- **Feed:** `https://www.ijmuidercourant.nl/sport/rss/`, met het filter `club`
  - Werkt: ja, RSS 2.0 met 50 berichten; dezelfde opbouw als de feeds van de Leeuwarder Courant.
  - Een feed over alleen de club bestaat niet: `/sport/sc-heerenveen/rss/` geeft een 404.
  - Gemeten op 18 november 2026, met één run van de importer op een lege database:
    `/sport/rss/`: 50 berichten gelezen, 0 `relevant`, 0 `doubtful` en 50 `irrelevant`; de importer sloeg niets over.
    Het nieuwste bericht van de bron is van 18 november 2026; 29 van de 50 bewaarde berichten staan achter de betaalmuur (`<premium>`).
  - Daarom komt er van deze krant weinig of niets op de site tot een bericht het filter haalt.
- **`robots.txt`:** laat ons de feed toe, op 18 november 2026 gelezen met onze user agent.
  Het is hetzelfde sjabloon als dat van de Leeuwarder Courant: het voorbehoud tegen tekst- en datamining staat als commentaar, `user-agent: *` heeft `Allow: /`, en alleen genoemde AI-crawlers zijn geweigerd.
- **Voorwaarden:** niet gelezen (zie _De controle_).
- **Meer tonen:** toestemming nodig; we tonen de kop, de link en de bronnaam.
- **Besluit: nemen.**
  De feeds zijn open en `robots.txt` weert ons niet.
  Het filter laat alleen berichten over de club door.

### De Flevopost

- **Domein:** `www.flevopost.nl`
- **Soort:** nieuws, regionaal huis-aan-huisblad voor Flevoland, van Mediahuis Noord
- **Uitgever:** Mediahuis, `publisher` `mediahuis` (zie _De Mediahuis-kranten_).
  De Flevopost staat in #1382 en niet in #1380.
- **Feed:** `https://www.flevopost.nl/sport/rss/`, met het filter `club`
  - Werkt: ja, RSS 2.0 met 50 berichten; dezelfde opbouw als de feeds van de Leeuwarder Courant, maar zonder `<premium>`.
  - Gemeten op 18 november 2026, met een run van de importer op een lege database: 50 berichten gelezen, 0 `relevant`, 0 `doubtful` en 50 `irrelevant`; de importer sloeg niets over.
    Het nieuwste bericht is van 16 november 2026, het oudste van 14 september 2026.
    Geen bericht staat achter de betaalmuur.
- **`robots.txt`:** laat ons de feed toe, hetzelfde sjabloon als dat van de andere kranten van Mediahuis.
- **Voorwaarden:** niet gelezen (zie _De controle_).
- **Meer tonen:** toestemming nodig; we tonen de kop, de link en de bronnaam.
- **Besluit: nemen.**
  De feed is open en `robots.txt` weert ons niet.
  Het filter laat alleen berichten over de club door.

### De Mediahuis-kranten

De kranten hierboven delen één platform en hebben dezelfde opbouw als de Leeuwarder Courant: dezelfde `<premium>`-markering (De Flevopost heeft geen berichten achter de betaalmuur), dezelfde tijdzone en dezelfde `guid`s.
De importer leest ze zonder aanpassing.
Een rubriek die niet bestaat, geeft een 404 met een lege RSS-tekst; de fetcher meldt een 404 als fout (`http-status`), dus de importer oordeelt op de status en niet op de tekst.

Een artikel kan onder meer merken staan.
De artikelcode is het getal voor `.html` in de link, en het is niet de code met een `~` van DPG Media (#1367).
Op 18 november 2026 vergeleken we de codes van alle feeds van Mediahuis, in één run op een lege database: 720 berichten van 10 kranten, en geen enkele code stond bij twee kranten (de berichten die twee feeds van één krant delen, zijn één rij).
De kranten delen wel artikelen: in een kopie van de database van acceptatie van 25 november 2026 stonden 147 koppen op één dag bij twee of meer kranten, en nog 4 koppen verspreid over twee dagen (2348 bewaarde berichten).
Daarom hebben alle elf kranten van Mediahuis, ook de Leeuwarder Courant en De Telegraaf, `publisher` `mediahuis`, en komt de sleutel uit de kop en de dag (#1711).
Een artikel van meer kranten tonen we één keer: bij de Leeuwarder Courant als zij het heeft, en anders bij de krant die het eerst publiceerde.
Een kop die per krant anders is geschreven, of een artikel dat een krant op een andere dag plaatst, blijft dubbel.
Zie _Mediahuis krijgt één uitgever, met een sleutel uit de kop en de dag_ in [`beslissingen/importer/`](beslissingen/importer/).

### De Stentor

- **Domein:** `www.destentor.nl`
- **Soort:** nieuws, regionaal dagblad voor de regio rond Zwolle en Apeldoorn, van DPG Media
- **Uitgever:** `dpg-media`, lokaal (#567): een artikel dat ook in het Algemeen Dagblad staat, tonen we bij deze krant als de kop PEC Zwolle of Go Ahead Eagles noemt, en anders bij het AD.
- **Feed:** `https://www.destentor.nl/sport/rss.xml`, met het filter `club`
  - Werkt: ja, een 200 met RSS 2.0, 31 berichten.
  - Gemeten op 18 november 2026, met een run van de importer op een lege database: 31 berichten gelezen, 0 `relevant`, 0 `doubtful` en 31 `irrelevant`; de importer sloeg niets over.
    Het nieuwste bericht is van 18 november 2026 (09:49 UTC).
  - Betaalmuur: ja, 5 van de 31 berichten hebben `<dpp:paid>true</dpp:paid>`; de importer leest ze als betaalmuur.
  - Gedeelde artikelen: 27 van de 31 berichten hebben een artikelcode die ook in het AD of De Gelderlander staat.
  - Het adres is `www.destentor.nl`; `www.stentor.nl` is een andere site (404).
- **`robots.txt`:** laat ons de feed toe, op 18 november 2026 gelezen met de user agent van de importer.
  Het is hetzelfde sjabloon als dat van het Algemeen Dagblad (zie _De kranten van DPG Media_).
- **Voorwaarden:** niet gelezen (zie _De controle_).
- **Meer tonen:** het voorbehoud zegt dat we de inhoud niet mogen hergebruiken; we tonen de kop, de link en de bronnaam.
- **Later:** vervangt het besluit om De Stentor af te wijzen, omdat we geen feed kenden (24 oktober 2026): `/sport/rss.xml` werkt, en `/voetbal/rss.xml` geeft hetzelfde.
- **Besluit: nemen.**
  De feed is open en `robots.txt` weert ons niet.
  Het filter laat alleen berichten over de club door.

### Brabants Dagblad

- **Domein:** `www.bd.nl`
- **Soort:** nieuws, regionaal dagblad van DPG Media voor Noord-Brabant
- **Uitgever:** `dpg-media`, lokaal (#567): een artikel dat ook in het Algemeen Dagblad staat, tonen we bij deze krant als de kop NAC Breda, Willem II, RKC Waalwijk, FC Den Bosch of TOP Oss noemt, en anders bij het AD.
- **Feed:** `https://www.bd.nl/sport/rss.xml`, met het filter `club`
  - Werkt: ja, een 200 met RSS 2.0, 31 berichten.
  - Gemeten op 18 november 2026, met een run van de importer op een lege database: 31 berichten gelezen, 0 `relevant`, 0 `doubtful` en 31 `irrelevant`; de importer sloeg niets over.
    Het nieuwste bericht is van 18 november 2026 (09:49 UTC).
  - Betaalmuur: ja, 15 van de 31 berichten hebben `<dpp:paid>true</dpp:paid>`; de importer leest ze als betaalmuur.
  - Gedeelde artikelen: 19 van de 31 berichten hebben een artikelcode die ook in het AD of De Gelderlander staat.
- **`robots.txt`:** laat ons de feed toe, op 18 november 2026 gelezen met de user agent van de importer.
  Het is hetzelfde sjabloon als dat van het Algemeen Dagblad (zie _De kranten van DPG Media_).
- **Voorwaarden:** niet gelezen (zie _De controle_).
- **Meer tonen:** het voorbehoud zegt dat we de inhoud niet mogen hergebruiken; we tonen de kop, de link en de bronnaam.
- **Besluit: nemen.**
  De feed is open en `robots.txt` weert ons niet.
  Het filter laat alleen berichten over de club door.

### Tubantia

- **Domein:** `www.tubantia.nl`
- **Soort:** nieuws, regionaal dagblad van DPG Media voor Twente
- **Uitgever:** `dpg-media`, lokaal (#567): een artikel dat ook in het Algemeen Dagblad staat, tonen we bij deze krant als de kop FC Twente of Heracles Almelo noemt, en anders bij het AD.
- **Feed:** `https://www.tubantia.nl/sport/rss.xml`, met het filter `club`
  - Werkt: ja, een 200 met RSS 2.0, 30 berichten.
  - Gemeten op 18 november 2026, met een run van de importer op een lege database: 30 berichten gelezen, 0 `relevant`, 0 `doubtful` en 30 `irrelevant`; de importer sloeg niets over.
    Het nieuwste bericht is van 18 november 2026 (09:55 UTC).
  - Betaalmuur: ja, 8 van de 30 berichten hebben `<dpp:paid>true</dpp:paid>`; de importer leest ze als betaalmuur.
  - Gedeelde artikelen: 24 van de 30 berichten hebben een artikelcode die ook in het AD of De Gelderlander staat.
- **`robots.txt`:** laat ons de feed toe, op 18 november 2026 gelezen met de user agent van de importer.
  Het is hetzelfde sjabloon als dat van het Algemeen Dagblad (zie _De kranten van DPG Media_).
- **Voorwaarden:** niet gelezen (zie _De controle_).
- **Meer tonen:** het voorbehoud zegt dat we de inhoud niet mogen hergebruiken; we tonen de kop, de link en de bronnaam.
- **Besluit: nemen.**
  De feed is open en `robots.txt` weert ons niet.
  Het filter laat alleen berichten over de club door.

### Eindhovens Dagblad

- **Domein:** `www.ed.nl`
- **Soort:** nieuws, regionaal dagblad van DPG Media voor Oost-Brabant
- **Uitgever:** `dpg-media`, lokaal (#567): een artikel dat ook in het Algemeen Dagblad staat, tonen we bij deze krant als de kop PSV, Jong PSV, FC Eindhoven of Helmond Sport noemt, en anders bij het AD.
- **Feed:** `https://www.ed.nl/sport/rss.xml`, met het filter `club`
  - Werkt: ja, een 200 met RSS 2.0, 31 berichten.
  - Gemeten op 18 november 2026, met een run van de importer op een lege database: 31 berichten gelezen, 0 `relevant`, 0 `doubtful` en 31 `irrelevant`; de importer sloeg niets over.
    Het nieuwste bericht is van 18 november 2026 (09:49 UTC).
  - Betaalmuur: ja, 14 van de 31 berichten hebben `<dpp:paid>true</dpp:paid>`; de importer leest ze als betaalmuur.
  - Gedeelde artikelen: 19 van de 31 berichten hebben een artikelcode die ook in het AD of De Gelderlander staat.
- **`robots.txt`:** laat ons de feed toe, op 18 november 2026 gelezen met de user agent van de importer.
  Het is hetzelfde sjabloon als dat van het Algemeen Dagblad (zie _De kranten van DPG Media_).
- **Voorwaarden:** niet gelezen (zie _De controle_).
- **Meer tonen:** het voorbehoud zegt dat we de inhoud niet mogen hergebruiken; we tonen de kop, de link en de bronnaam.
- **Besluit: nemen.**
  De feed is open en `robots.txt` weert ons niet.
  Het filter laat alleen berichten over de club door.

### BN DeStem

- **Domein:** `www.bndestem.nl`
- **Soort:** nieuws, regionaal dagblad van DPG Media voor West-Brabant
- **Uitgever:** `dpg-media`, lokaal (#567): een artikel dat ook in het Algemeen Dagblad staat, tonen we bij deze krant als de kop NAC Breda noemt, en anders bij het AD.
- **Feed:** `https://www.bndestem.nl/sport/rss.xml`, met het filter `club`
  - Werkt: ja, een 200 met RSS 2.0, 31 berichten.
  - Gemeten op 18 november 2026, met een run van de importer op een lege database: 31 berichten gelezen, 0 `relevant`, 0 `doubtful` en 31 `irrelevant`; de importer sloeg niets over.
    Het nieuwste bericht is van 18 november 2026 (09:49 UTC).
  - Betaalmuur: ja, 14 van de 31 berichten hebben `<dpp:paid>true</dpp:paid>`; de importer leest ze als betaalmuur.
  - Gedeelde artikelen: 21 van de 31 berichten hebben een artikelcode die ook in het AD of De Gelderlander staat.
- **`robots.txt`:** laat ons de feed toe, op 18 november 2026 gelezen met de user agent van de importer.
  Het is hetzelfde sjabloon als dat van het Algemeen Dagblad (zie _De kranten van DPG Media_).
- **Voorwaarden:** niet gelezen (zie _De controle_).
- **Meer tonen:** het voorbehoud zegt dat we de inhoud niet mogen hergebruiken; we tonen de kop, de link en de bronnaam.
- **Besluit: nemen.**
  De feed is open en `robots.txt` weert ons niet.
  Het filter laat alleen berichten over de club door.

### PZC

- **Domein:** `www.pzc.nl`
- **Soort:** nieuws, regionaal dagblad van DPG Media voor Zeeland
- **Uitgever:** `dpg-media`, niet lokaal (zie _De kranten van DPG Media_): de krant volgt geen club uit het register, dus een artikel dat ook in het AD staat, tonen we bij het AD.
- **Feed:** `https://www.pzc.nl/sport/rss.xml`, met het filter `club`
  - Werkt: ja, een 200 met RSS 2.0, 30 berichten.
  - Gemeten op 18 november 2026, met een run van de importer op een lege database: 30 berichten gelezen, 0 `relevant`, 0 `doubtful` en 30 `irrelevant`; de importer sloeg niets over.
    Het nieuwste bericht is van 18 november 2026 (09:49 UTC).
  - Betaalmuur: ja, 6 van de 30 berichten hebben `<dpp:paid>true</dpp:paid>`; de importer leest ze als betaalmuur.
  - Gedeelde artikelen: 23 van de 30 berichten hebben een artikelcode die ook in het AD of De Gelderlander staat.
  - In Zeeland speelt geen club uit het register: de krant is niet lokaal en heeft geen lijst met clubs.
- **`robots.txt`:** laat ons de feed toe, op 18 november 2026 gelezen met de user agent van de importer.
  Het is hetzelfde sjabloon als dat van het Algemeen Dagblad (zie _De kranten van DPG Media_).
- **Voorwaarden:** niet gelezen (zie _De controle_).
- **Meer tonen:** het voorbehoud zegt dat we de inhoud niet mogen hergebruiken; we tonen de kop, de link en de bronnaam.
- **Besluit: nemen.**
  De feed is open en `robots.txt` weert ons niet.
  Het filter laat alleen berichten over de club door.

### de Volkskrant

- **Domein:** `www.volkskrant.nl`
- **Soort:** nieuws, landelijk dagblad van DPG Media
- **Uitgever:** `dpg-media`, niet lokaal (zie _De kranten van DPG Media_): de krant volgt geen club uit het register, dus een artikel dat ook in het AD staat, tonen we bij het AD.
- **Feed:** `https://www.volkskrant.nl/sport/rss.xml`, met het filter `club`
  - Werkt: ja, een 200 met RSS 2.0, 38 berichten.
  - Gemeten op 18 november 2026, met een run van de importer op een lege database: 38 berichten gelezen, 0 `relevant`, 0 `doubtful` en 38 `irrelevant`; de importer sloeg niets over.
    Het nieuwste bericht is van 17 november 2026 (14:38 UTC).
  - Betaalmuur: de feed heeft geen `<dpp:paid>`; de importer zet geen betaalmuur.
  - Gedeelde artikelen: geen berichten van de 38 hebben een artikelcode die ook in het AD of De Gelderlander staat, al hebben alle 38 een code met een `~`.
  - Geen kop noemt Heerenveen; het filter liet dus niets door.
- **`robots.txt`:** laat ons de feed toe, op 18 november 2026 gelezen met de user agent van de importer.
  Het is hetzelfde sjabloon als dat van het Algemeen Dagblad (zie _De kranten van DPG Media_).
- **Voorwaarden:** niet gelezen (zie _De controle_).
- **Meer tonen:** het voorbehoud zegt dat we de inhoud niet mogen hergebruiken; we tonen de kop, de link en de bronnaam.
- **Besluit: nemen.**
  De feed is open en `robots.txt` weert ons niet.
  Het filter laat alleen berichten over de club door.

### Trouw

- **Domein:** `www.trouw.nl`
- **Soort:** nieuws, landelijk dagblad van DPG Media
- **Uitgever:** `dpg-media`, niet lokaal (zie _De kranten van DPG Media_): de krant volgt geen club uit het register, dus een artikel dat ook in het AD staat, tonen we bij het AD.
- **Feed:** `https://www.trouw.nl/sport/rss.xml`, met het filter `club`
  - Werkt: ja, een 200 met RSS 2.0, 35 berichten.
  - Gemeten op 18 november 2026, met een run van de importer op een lege database: 35 berichten gelezen, 0 `relevant`, 0 `doubtful` en 35 `irrelevant`; de importer sloeg niets over.
    Het nieuwste bericht is van 17 november 2026 (11:00 UTC).
  - Betaalmuur: de feed heeft geen `<dpp:paid>`; de importer zet geen betaalmuur.
  - Gedeelde artikelen: geen berichten van de 35 hebben een artikelcode die ook in het AD of De Gelderlander staat, al hebben alle 35 een code met een `~`.
  - Het oudste bericht is van 27 december 2024.
- **`robots.txt`:** laat ons de feed toe, op 18 november 2026 gelezen met de user agent van de importer.
  Het is hetzelfde sjabloon als dat van het Algemeen Dagblad (zie _De kranten van DPG Media_).
- **Voorwaarden:** niet gelezen (zie _De controle_).
- **Meer tonen:** het voorbehoud zegt dat we de inhoud niet mogen hergebruiken; we tonen de kop, de link en de bronnaam.
- **Besluit: nemen.**
  De feed is open en `robots.txt` weert ons niet.
  Het filter laat alleen berichten over de club door.

### Het Parool

- **Domein:** `www.parool.nl`
- **Soort:** nieuws, landelijk dagblad van DPG Media voor Amsterdam
- **Uitgever:** `dpg-media`, niet lokaal (zie _De kranten van DPG Media_): de krant volgt geen club uit het register, dus een artikel dat ook in het AD staat, tonen we bij het AD.
- **Feed:** `https://www.parool.nl/sport/rss.xml`, met het filter `club`
  - Werkt: ja, een 200 met RSS 2.0, 41 berichten.
  - Gemeten op 18 november 2026, met een run van de importer op een lege database: 41 berichten gelezen, 0 `relevant`, 0 `doubtful` en 41 `irrelevant`; de importer sloeg niets over.
    Het nieuwste bericht is van 17 november 2026 (14:32 UTC).
  - Betaalmuur: de feed heeft geen `<dpp:paid>`; de importer zet geen betaalmuur.
  - Gedeelde artikelen: geen berichten van de 41 hebben een artikelcode die ook in het AD of De Gelderlander staat, al hebben alle 41 een code met een `~`.
- **`robots.txt`:** laat ons de feed toe, op 18 november 2026 gelezen met de user agent van de importer.
  Het is hetzelfde sjabloon als dat van het Algemeen Dagblad (zie _De kranten van DPG Media_).
- **Voorwaarden:** niet gelezen (zie _De controle_).
- **Meer tonen:** het voorbehoud zegt dat we de inhoud niet mogen hergebruiken; we tonen de kop, de link en de bronnaam.
- **Besluit: nemen.**
  De feed is open en `robots.txt` weert ons niet.
  Het filter laat alleen berichten over de club door.

### De kranten van DPG Media

De vijf regionale kranten hierboven, de Volkskrant, Trouw en Het Parool delen één platform met het Algemeen Dagblad en De Gelderlander: dezelfde opbouw van de feed, dezelfde `robots.txt` en dezelfde artikelcode (de acht of negen tekens achter de `~` in de link).
Alle negen hebben `publisher` `dpg-media`, zodat een artikel dat in meer dan één krant staat, één keer in de lijst komt (#1367).
Een regionale krant is `local` en heeft een lijst met gevolgde clubs als er een club uit het register in haar regio speelt; De Stentor volgt PEC Zwolle en Go Ahead Eagles, het Brabants Dagblad NAC Breda, Willem II, RKC Waalwijk, FC Den Bosch en TOP Oss, Tubantia FC Twente en Heracles Almelo, het Eindhovens Dagblad PSV, Jong PSV, FC Eindhoven en Helmond Sport, en BN DeStem NAC Breda.
De PZC en de drie landelijke kranten volgen geen club.
De namen zijn die van `otherClubFullNames` in `apps/importer/src/relevance-terms.ts`.
De zes regionale kranten hebben `<dpp:paid>` en lezen de paywall zoals het AD (`paywallNamespaces` in `apps/importer/src/read-feed.ts`); de Volkskrant, Trouw en Het Parool hebben het element niet, dus de importer zet geen betaalmuur.
De tijden zijn in GMT, zoals bij het AD, en er is geen regel per domein voor de tijdzone nodig.
De `robots.txt` weert ons niet van de feeds; het voorbehoud tegen scrapen staat als commentaar en verwijst naar de voorwaarden, zoals bij het AD en De Gelderlander, die we al nemen.
De tests staan in `apps/importer/src/import-feeds.test.ts` ("importing the dailies of DPG Media, the way the register has them") en `apps/importer/src/read-feed.test.ts`.

### Nederlands Dagblad

- **Domein:** `www.nd.nl`
- **Soort:** nieuws, landelijk dagblad op christelijke grondslag
- **Uitgever:** geen in het register.
- **Feed:** `https://www.nd.nl/sport/rss`, met het filter `club`
  - Werkt: ja, RSS 2.0 met 50 berichten, met tijden als `Z`; de importer leest ze als UTC.
  - Het is de algemene feed van de krant: geen van de 50 links staat onder een sportrubriek (`/varia/`, `/nieuws/economie/` en dergelijke).
    Het filter blijft er dus op, en het is nodig.
  - Gemeten op 18 november 2026, met een run van de importer op een lege database: 50 berichten gelezen, 0 `relevant`, 0 `doubtful` en 50 `irrelevant`; de importer sloeg niets over.
    Het nieuwste bericht is van 18 november 2026 (09:57 UTC).
    Geen bericht staat achter de betaalmuur; de feed heeft er geen teken voor.
- **`robots.txt`:** laat ons toe (`User-agent: *` met `Allow: /`).
  De regel `Content-Signal: ai-train=no, search=yes, ai-input=no` en de geweigerde AI-crawlers gaan over AI en zoekmachines, niet over een importer die een kop en een link overneemt.
- **Voorwaarden:** niet gelezen (zie _De controle_).
- **Meer tonen:** toestemming nodig; we tonen de kop, de link en de bronnaam.
- **Besluit: nemen.**
  De feed is open en `robots.txt` weert ons niet.
  Het filter laat alleen berichten over de club door.

## Nemen na het relevantiefilter (#74)

Deze feeds zijn breed.
Ze staan nog niet in het register.
Het filter dat de berichten over de club eruit haalt, is er nu (#74), en Omrop Fryslân, NOS, het Algemeen Dagblad, De Gelderlander, ESPN NL, Rijnmond, RTV Noord en OOG Groningen (hierboven) draaien ermee.
Een telling op één momentopname van een paar dagen zegt weinig over hoe vaak de club erin staat; dat meten we per bron, met een run van de importer, zoals bij Omrop Fryslân.

### Voetbal International, de brede feed

De bron staat al in het register (zie boven), maar deze feed niet.

- **Feed:** `https://www.vi.nl/feed/news.xml`
  - Werkt: ja, RSS 2.0 met 24 berichten; het nieuwste is van 23 oktober 2026, het oudste van dezelfde dag.
  - Over sc Heerenveen: geen enkel bericht in de kop, de categorieën of de intro.
  - Betaalmuur: ja, 1 van de 24 berichten heeft de categorie `PRO`.
- **`robots.txt`, voorwaarden en meer tonen:** zoals boven.
- **Besluit: nemen na het relevantiefilter (#74).**
  De feed bevat alle voetbalnieuws van het blad, en daar staat de club regelmatig tussen.
  De tagfeed hierboven bevat al wat over de club gaat.

## Eerst toestemming

### sc Heerenveen, het officiële nieuws

Hoort bij #16.

- **Domein:** `www.sc-heerenveen.nl`
- **Soort:** club
- **Feed:** een feed van een dienst van een derde (`politepaul.com`), die de nieuwspagina van de club omzet in een feed.
  - Werkt: nee.
    Het adres antwoordt met een 404 en de tekst dat de feed is uitgezet.
  - Over sc Heerenveen: niet te tellen.
  - Betaalmuur: niet te zeggen.
- **`robots.txt`** van `www.sc-heerenveen.nl`: laat alles toe, behalve `/bin/` en `/umbraco/`.
  Er staat geen voorbehoud tegen datamining.
  De dienst van de derde heeft geen `robots.txt` (404).
- **Voorwaarden:** er is geen pagina met voorwaarden, alleen een privacyverklaring van 11 februari 2021.
  Onderaan staat "Auteursrecht voorbehouden".
  Over automatisch lezen, datamining of hergebruik staat niets.
- **Meer tonen:** de bron zegt er niets over; we vragen toestemming voor meer dan de standaard.
- **Besluit: eerst toestemming.**
  Het officiële nieuws van de club vraagt een schriftelijk ja, en de feed loopt via een dienst van een derde die we niet gebruiken.
  Dat valt onder #16.

## Afwijzen

### RTV Drenthe

- **Domein:** `www.rtvdrenthe.nl`
- **Soort:** nieuws, regionale publieke omroep
- **Feed:** `https://www.rtvdrenthe.nl/rss/index.xml`
  - Werkt: ja, RSS 2.0 met 50 berichten; het nieuwste is van 23 oktober 2026, het oudste van 20 oktober 2026.
  - Over sc Heerenveen: geen enkel bericht in de kop, de categorieën of de intro.
  - Betaalmuur: nee.
- **`robots.txt`:** laat ons de feed toe; een lange lijst crawlers is bij naam geweigerd, wij niet.
- **Voorwaarden** (`Voorwaarden en privacy`, deels van 25 mei 2021): het is niet toegestaan de inhoud op geautomatiseerde wijze te raadplegen, en het systematisch linken ("content aggregation") mag alleen met schriftelijke toestemming.
  Overnemen of publiceren vraagt schriftelijke toestemming.
- **Meer tonen:** toestemming nodig.
- **Besluit: afwijzen.**
  De feed is het regionieuws van Drenthe, en geen van de 50 berichten gaat over sc Heerenveen.
  De voorwaarden verbieden bovendien het automatisch raadplegen.

### RTV Oost

- **Domein:** `www.oost.nl`
- **Soort:** nieuws, regionale publieke omroep
- **Feed:** `https://www.oost.nl/rss/index.xml`
  - Werkt: ja, RSS 2.0 met 50 berichten; het nieuwste is van 23 oktober 2026, het oudste van 20 oktober 2026.
  - Over sc Heerenveen: geen enkel bericht in de kop, de categorieën of de intro.
  - Betaalmuur: nee.
- **`robots.txt`:** laat ons de feed toe; een lange lijst crawlers is bij naam geweigerd, wij niet.
- **Voorwaarden:** er is geen pagina met voorwaarden, alleen een privacyverklaring (april 2024) en een pagina over kunstmatige intelligentie bij de omroep zelf.
  Over automatisch lezen, datamining of hergebruik staat niets.
- **Meer tonen:** de bron zegt er niets over.
- **Besluit: afwijzen.**
  De feed is het regionieuws van Overijssel, en geen van de 50 berichten gaat over sc Heerenveen.

### Omroep Gelderland

- **Domein:** `www.gld.nl`
- **Soort:** nieuws, regionale publieke omroep
- **Feed:** `https://www.gld.nl/rss/index.xml`
  - Werkt: ja, RSS 2.0 met 50 berichten; het nieuwste is van 23 oktober 2026, het oudste van 22 oktober 2026.
  - Over sc Heerenveen: geen enkel bericht in de kop, de categorieën of de intro.
  - Betaalmuur: nee.
- **`robots.txt`:** laat ons de feed toe; een lange lijst crawlers is bij naam geweigerd, wij niet.
- **Voorwaarden** (algemene voorwaarden, zonder datum): het aanbod is alleen voor privégebruik en nooit voor commercieel gebruik.
  Over datamining staat niets.
  Een eigen pagina met RSS-feeds noemt geen voorwaarden.
- **Meer tonen:** de voorwaarden beperken het hergebruik tot privégebruik.
- **Besluit: afwijzen.**
  De feed is het regionieuws van Gelderland, en geen van de 50 berichten gaat over sc Heerenveen.

### RTV Utrecht

- **Domein:** `www.rtvutrecht.nl`
- **Soort:** nieuws, regionale publieke omroep
- **Feed:** `https://www.rtvutrecht.nl/rss/index.xml`
  - Werkt: ja, RSS 2.0 met 50 berichten; het nieuwste is van 23 oktober 2026, het oudste van 21 oktober 2026.
  - Over sc Heerenveen: geen enkel bericht in de kop, de categorieën of de intro.
  - Betaalmuur: nee.
- **`robots.txt`:** laat ons de feed toe; een lange lijst crawlers is bij naam geweigerd, wij niet.
- **Voorwaarden:** er is geen pagina met voorwaarden, alleen een privacyverklaring.
  Over automatisch lezen, datamining of hergebruik staat niets.
  Een eigen pagina met RSS-feeds noemt geen voorwaarden.
- **Meer tonen:** de bron zegt er niets over.
- **Besluit: afwijzen.**
  De feed is het regionieuws van Utrecht, en geen van de 50 berichten gaat over sc Heerenveen.

### Omroep Flevoland

- **Domein:** `www.omroepflevoland.nl`
- **Soort:** nieuws, regionale publieke omroep
- **Feed:** `https://www.omroepflevoland.nl/rss/index.xml`
  - Werkt: nee.
    Het adres antwoordt op 24 oktober 2026 met een 404.
  - Over sc Heerenveen: niet te tellen.
  - Betaalmuur: niet te zeggen.
- **`robots.txt`:** sluit alleen `/nos/`.
- **Voorwaarden:** er is geen pagina met voorwaarden; wel een privacyreglement van 2018 en statuten.
  Over automatisch lezen, datamining of hergebruik staat niets.
- **Meer tonen:** de bron zegt er niets over.
- **Besluit: afwijzen.**
  De feed geeft een 404, en de omroep is die van Flevoland.

### NH Nieuws

- **Domein:** `www.nhnieuws.nl` (de feed staat op `rss.nhnieuws.nl`)
- **Soort:** nieuws, regionale publieke omroep
- **Feed:** `https://rss.nhnieuws.nl/rss/sport`
  - Werkt: ja, RSS 2.0 met 25 berichten; het nieuwste is van 23 oktober 2026, het oudste van 18 oktober 2026.
  - Over sc Heerenveen: geen enkel bericht in de kop, de categorieën of de intro.
  - Betaalmuur: nee.
- **`robots.txt`:** `rss.nhnieuws.nl` heeft er geen (404), dus alles mag.
- **Voorwaarden:** we vonden geen pagina met voorwaarden.
- **Meer tonen:** de bron zegt er niets over.
- **Besluit: afwijzen.**
  De feed is het sportnieuws van Noord-Holland, en geen van de 25 berichten gaat over sc Heerenveen.

### Omroep West

- **Domein:** `www.omroepwest.nl`
- **Soort:** nieuws, regionale publieke omroep
- **Feed:** `https://www.omroepwest.nl/rss/index.xml`
  - Werkt: ja, RSS 2.0 met 50 berichten; het nieuwste is van 23 oktober 2026, het oudste van 20 oktober 2026.
  - Over sc Heerenveen: geen bericht in de kop of de categorieën, 1 in de intro.
  - Betaalmuur: nee.
- **`robots.txt`:** laat ons de feed toe; een lange lijst crawlers is bij naam geweigerd, wij niet.
- **Voorwaarden** (algemene voorwaarden, privacydeel van 24 mei 2018): koppen mogen via de RSS-feed en ongewijzigd worden overgenomen.
  Al het andere vraagt schriftelijke toestemming.
  Over datamining staat niets.
- **Meer tonen:** toestemming nodig.
- **Besluit: afwijzen.**
  De feed is het regionieuws van Zuid-Holland, en alleen één intro noemt de club.

### Omroep Zeeland

- **Domein:** `www.omroepzeeland.nl`
- **Soort:** nieuws, regionale publieke omroep
- **Feed:** `https://www.omroepzeeland.nl/rss/index.xml`
  - Werkt: ja, RSS 2.0 met 50 berichten; het nieuwste is van 23 oktober 2026, het oudste van 19 oktober 2026.
  - Over sc Heerenveen: geen enkel bericht in de kop, de categorieën of de intro.
  - Betaalmuur: nee.
- **`robots.txt`:** laat ons de feed toe; een lange lijst crawlers is bij naam geweigerd, wij niet.
- **Voorwaarden:** er is geen pagina met voorwaarden, alleen een privacyverklaring van 9 mei 2019.
  Over automatisch lezen, datamining of hergebruik staat niets.
- **Meer tonen:** de bron zegt er niets over.
- **Besluit: afwijzen.**
  De feed is het regionieuws van Zeeland, en geen van de 50 berichten gaat over sc Heerenveen.

### Omroep Brabant

- **Domein:** `www.omroepbrabant.nl`
- **Soort:** nieuws, regionale publieke omroep
- **Feed:** `https://www.omroepbrabant.nl/rss/index.xml`
  - Werkt: het adres verwijst door (301) naar `https://www.omroepbrabant.nl/rss`, en dat is geldige RSS 2.0 met 25 berichten; het nieuwste is van 23 oktober 2026.
  - Over sc Heerenveen: geen enkel bericht in de kop, de categorieën of de intro.
  - Betaalmuur: nee.
- **`robots.txt`:** laat ons de feed toe; er staat een verwijzing naar een bestand voor AI-modellen in.
- **Voorwaarden:** er is geen pagina met voorwaarden, alleen een privacyverklaring van juni 2020.
  Over automatisch lezen, datamining of hergebruik staat niets.
- **Meer tonen:** de bron zegt er niets over.
- **Besluit: afwijzen.**
  De feed is het regionieuws van Noord-Brabant, en geen van de 25 berichten gaat over sc Heerenveen.

### Eredivisie.nl

- **Domein:** `eredivisie.nl`
- **Soort:** nieuws, de competitie
- **Feed:** `https://eredivisie.nl/cache/site/EredivisieNL/esi/feeds/news.rss`
  - Werkt: niet gecontroleerd.
    `robots.txt` sluit het pad `/cache/` voor alle crawlers, ook voor ons, dus we hebben de feed niet opgehaald.
  - Over sc Heerenveen: niet te tellen.
  - Betaalmuur: niet te zeggen.
- **`robots.txt`:** sluit onder meer `/cache/`, `/cpresources/` en `/vendor/`.
  Er staat geen voorbehoud tegen datamining in.
- **Voorwaarden** (algemene voorwaarden, "© 2021"): het is verboden software voor datamining, robots, spiders of scrapers te gebruiken om pagina's te volgen of te kopiëren, en om de site massaal te downloaden.
  Gebruik is alleen voor persoonlijke doeleinden, bewaren of verspreiden van tekst, beeld of geluid vraagt schriftelijke toestemming van Eredivisie CV, en links van en naar de site zijn zonder toestemming niet toegestaan.
- **Meer tonen:** toestemming nodig.
- **Besluit: afwijzen.**
  `robots.txt` weigert ons de feed, en de voorwaarden verbieden robots en links zonder toestemming.

### NRC

- **Domein:** `www.nrc.nl`
- **Soort:** nieuws, landelijk dagblad
- **Feed:** `https://www.nrc.nl/sectie/sport/rss/`
  - Werkt: nee, in de zin dat hij niets nieuws geeft: een 200 met RSS 2.0 en 29 berichten, maar het nieuwste is van 29 april 2019 en het oudste van 11 april 2019.
  - Gemeten op 18 november 2026, met een run van de importer: 29 berichten, geen enkele over sc Heerenveen.
  - Betaalmuur: de feed heeft er geen teken voor.
- **`robots.txt`:** weert ons niet van de feed; het voorbehoud tegen tekst- en datamining staat als commentaar.
- **Voorwaarden:** niet gelezen (zie _De controle_); de feed zegt zelf dat hij alleen voor persoonlijk, niet-commercieel gebruik is.
- **Meer tonen:** toestemming nodig.
- **Besluit: afwijzen.**
  De feed is al meer dan zeven jaar niet bijgewerkt.
  Geeft NRC een feed die wel loopt, dan komt hij erin met het filter `club`.

### Reformatorisch Dagblad

- **Domein:** `www.rd.nl`
- **Soort:** nieuws, landelijk dagblad op reformatorische grondslag
- **Feed:** er is geen feed om te beoordelen; we vonden er geen.
- **Besluit: afwijzen.**
  Zonder feed is er niets te lezen.

### Het Financieele Dagblad

- **Domein:** `fd.nl`
- **Soort:** nieuws, landelijk dagblad voor economie
- **Feed:** er is geen feed om te beoordelen; we vonden er geen.
- **Besluit: afwijzen.**
  Zonder feed is er niets te lezen, en de krant schrijft zelden over voetbal.

### Barneveldse Krant

- **Domein:** `www.barneveldsekrant.nl`
- **Soort:** nieuws, regionaal dagblad
- **Feed:** er is alleen een algemene feed (`/rss`) van de hele krant; een feed van de sport vonden we niet.
- **Besluit: afwijzen.**
  Er is geen feed van de sport, en de krant schrijft voor de regio rond Barneveld.

### FC Groningen

- **Domein:** `www.fcgroningen.nl`
- **Soort:** club
- **Feed:** `https://fcgroningen.nl/nieuws/feed/`
  - Werkt: het adres verwijst door (301) naar `https://www.fcgroningen.nl/nieuws/feed/`.
    Dat is geldige RSS 2.0, maar zonder berichten: het is de feed met reacties op het nieuws, voor het laatst bijgewerkt op 16 november 2022.
  - Over sc Heerenveen: niet van toepassing.
  - Betaalmuur: nee.
- **`robots.txt`:** de website heeft er geen (404), dus alles mag.
- **Voorwaarden:** de algemene voorwaarden gaan over seizoenkaarten, de webwinkel en het stadion.
  Over automatisch lezen, datamining of hergebruik staat niets.
  Onderaan staat "Auteursrechten voorbehouden".
- **Meer tonen:** de bron zegt er niets over.
- **Besluit: afwijzen.**
  Het is een andere club, en de site gaat over sc Heerenveen.
  De feed is bovendien leeg.

### PEC Zwolle

- **Domein:** `peczwolle.nl`
- **Soort:** club
- **Feed:** `https://peczwolle.nl/nieuws/feed/`
  - Werkt: nee.
    Het adres verwijst door naar `https://peczwolle.nl/nieuws/feed`, en dat antwoordt met een 404.
  - Over sc Heerenveen: niet van toepassing.
  - Betaalmuur: niet te zeggen.
- **`robots.txt`:** laat alles toe.
- **Voorwaarden:** er is geen pagina met voorwaarden, alleen een privacyverklaring.
  Over automatisch lezen, datamining of hergebruik staat niets.
  Onderaan staat "© 2026 PEC Zwolle".
- **Meer tonen:** de bron zegt er niets over.
- **Besluit: afwijzen.**
  Het is een andere club, en de site gaat over sc Heerenveen.
  De feed geeft ook een 404.

## Podcasts

Een podcast is een bron van het soort podcast, en een aflevering is een item (#14).
De importer leest de feed met dezelfde lezer als een nieuwsfeed.
De Sportcast is de uitzondering: die leest hij met de YouTube Data API.
De link van een aflevering is het element `link`, de pagina van de aflevering, en nooit de `enclosure`, het MP3-bestand.
Zo sturen we de luisteraar naar de pagina van de maker.
Bij de Sportcast is de pagina van de aflevering de pagina van de video op YouTube.
Een aflevering zonder bruikbare `link` slaat de importer over.
Wat we tonen, staat in het issue over het tonen van de afleveringen (#188).

Op 24 oktober 2026 hebben we de vier feeds en hun `robots.txt` één keer opgehaald, met de user agent van de importer.
We telden de afleveringen, de datum van de eerste en de nieuwste (in UTC), en hoeveel afleveringen Heerenveen in de titel of de beschrijving noemen.
Dat is een andere telling dan bij het nieuws, dat de categorieën meetelt, want een podcastfeed heeft die niet.
Voor Omroep Abe en Radio Camataru draaiden we daarna de importer lokaal, en die zette alle afleveringen in de database, zonder een aflevering over te slaan.
De pagina's met voorwaarden van de makers hebben we niet gelezen.

### Omroep Abe

- **Domein:** `omny.fm`
- **Soort:** podcast van de Leeuwarder Courant, wekelijks
- **Feed:** `https://www.omnycontent.com/d/playlist/fdd7ab40-270d-4a1e-a257-acd200da1324/6470c909-db21-4ceb-a53d-b2940145c1ee/06a49ae8-2226-44c4-bbf0-b2940145c83c/podcast.rss`
  - Werkt: ja, RSS 2.0 met 224 afleveringen; de nieuwste is van 19 oktober 2026, de oudste van 6 oktober 2021.
    Dat is ongeveer één aflevering per week.
  - Over sc Heerenveen: 205 van de 224 noemen Heerenveen in de titel of de beschrijving.
  - Link: de pagina van de aflevering op `omny.fm`, zoals `https://omny.fm/shows/omroep-abe/<aflevering>`.
  - Verzoeken: de feed stuurt een `ETag`, dus een run zonder nieuwe aflevering krijgt "niet gewijzigd" in plaats van de feed van bijna 1 MB.
- **`robots.txt`:** op `www.omnycontent.com` staat `Allow: /` voor iedereen.
- **Beschrijving:** in het register staat de tekst van de maker uit het kanaal van de feed, zonder de HTML (zie _De beschrijving van een podcast is die van de maker_ in [`beslissingen/importer/`](beslissingen/importer/)).
- **Meer tonen:** alleen met toestemming van de Leeuwarder Courant; het artwork en de beschrijving of shownotes van een aflevering bewaren we niet.
- **Besluit: nemen.**
  De podcast gaat bijna helemaal over de club, heeft een pagina per aflevering en laat ons de feed lezen.

### Radio Camataru

- **Domein:** `radiocamataru.podbean.com`
- **Soort:** podcast van supporters, wekelijks
- **Feed:** `https://feed.podbean.com/radiocamataru/feed.xml`
  - Werkt: ja, RSS 2.0 met 100 afleveringen; de nieuwste is van 19 oktober 2026, de oudste van 5 maart 2024.
  - Over sc Heerenveen: 95 van de 100 noemen Heerenveen in de titel of de beschrijving.
  - Link: de pagina van de aflevering op Podbean, zoals `https://radiocamataru.podbean.com/e/<aflevering>/`.
  - Verzoeken: de feed stuurt een `ETag`.
- **`robots.txt`:** op `feed.podbean.com` sluit alleen een paar paden van Podbean zelf, zoals het zoeken en de profielen; de feed is open.
- **Beschrijving:** in het register staat de tekst van de maker uit het kanaal van de feed.
- **Meer tonen:** alleen met toestemming van de makers; het artwork en de beschrijving of shownotes van een aflevering bewaren we niet.
- **Besluit: nemen.**
  De podcast gaat bijna helemaal over de club, heeft een pagina per aflevering en laat ons de feed lezen.

### Sportcast, van Omrop Fryslân

- **Domein:** `www.youtube.com`, het register noemt de bron "Sportcast (Omrop Fryslân)"
- **Soort:** podcast over het betaalde voetbal in Friesland, over sc Heerenveen en SC Cambuur, elke week
- **Feed:** de afspeellijst "Sportcast" op het YouTube-kanaal van Omrop Fryslân, `PLTV2DMVEXCnVJU7YVmWzdsLli_3efefgt` op het kanaal `UCw1d4l8j8PaDSr2CqsZU4wg`.
  We lezen hem met de YouTube Data API (`playlistItems.list` en `videos.list`), met een sleutel, en niet als feed (zie _De YouTube-lezer_ in de [README van de importer](../apps/importer/README.md)).
  - De afspeellijst loopt sinds 18 oktober 2022, ongeveer elke maandag een aflevering van zo'n 59 minuten.
  - Over sc Heerenveen: op 17 november 2026 noemden 5 van de 15 nieuwste titels de club, de rest gaat over Cambuur of het voetbal in het algemeen.
    We tonen toch elke aflevering, zonder filter (zie _De Sportcast komt als podcast uit de YouTube Data API_ in [`beslissingen/importer/`](beslissingen/importer/)).
  - Link: elke aflevering heeft een eigen pagina op YouTube, `https://www.youtube.com/watch?v=<id>`.
  - De beschrijving in het register is de tekst van de maker, van de pagina van het programma bij Omrop Fryslân (`https://www.omropfryslan.nl/fy/podcast/sportcast`), letterlijk en in het Fries.
- **De podcastfeed zonder sleutel:** `https://tydlik.omropfryslan.nl/xml/podcast/788619` mag de fetcher niet lezen.
  Op `tydlik.omropfryslan.nl` staat `Disallow: /` voor iedereen in `robots.txt`.
  Ook `youtube.com/feeds/videos.xml` staat in de `robots.txt` van YouTube op `Disallow`, en die feed geeft geen duur.
  `googleapis.com` heeft geen `robots.txt` (404), dus de API mag.
- **Voorwaarden:** de API Services Terms of Service van YouTube.
  Gegevens van de API mogen hoogstens 30 dagen oud zijn zonder dat we ze opnieuw ophalen of verwijderen, en de import ververst ze elke dag.
  We kopiëren de video niet, we tonen geen miniatuur, speler of kijkcijfers, en we noemen YouTube bij de bron met een link naar de gebruiksvoorwaarden van YouTube.
- **Besluit: nemen**, sinds 17 november 2026.
  De afleveringen staan als afspeellijst op YouTube, met een eigen pagina per aflevering, en de API is voor ons open.
  Eerder, op 25 oktober 2026, wezen we de podcastfeed af:
  die was voor ons gesloten, ging over Friese sport in het algemeen, had geen pagina per aflevering, en 53 van de nieuwste 200 afleveringen noemden de club in de titel (2 keer "Heerenveen", 50 keer "Hearrenfean" en 1 keer "Feanster").
  Dat telden we met de lookup van Apple Podcasts, die alleen de nieuwste 200 geeft.
  De podcastfeed (390 afleveringen, de nieuwste van 19 oktober 2026, de oudste van 31 juli 2018) blijft voor ons gesloten.

### De Bestuurskamer

- **Domein:** `audiohuis.com`, de maker waar het kanaal van de feed naar verwijst.
  Niet `omny.fm`, waar de afleveringen staan: dat domein is van Omroep Abe en een domein staat maar één keer in het register.
- **Soort:** podcast van FC Afkicken, waarin vier bestuurders uit het betaalde voetbal praten over hun werk; een van hen is Ferry de Haan, de algemeen directeur van sc Heerenveen.
  Elke week, met een zomerstop van juni tot half augustus.
- **Feed:** `https://www.omnycontent.com/d/playlist/8eb8a8d4-9a01-4d7a-ba38-b2ff00825c5a/148d535c-b046-4e14-b6fd-b36100a38ef9/017f7c46-347b-4126-8ed4-b36100a38f09/podcast.rss`
  - Werkt: ja, RSS 2.0 met 54 afleveringen op 19 december 2026; de nieuwste is van 15 december 2026, de oudste van 15 september 2025 (tijden in UTC).
    De importer las ze op die dag alle 54, zonder er een over te slaan.
  - Over sc Heerenveen: 1 van de 54 titels noemt de club, en 49 afleveringen noemen haar in de titel of de beschrijving, vooral doordat de vaste inleiding de bestuurders opsomt.
    We tonen toch elke aflevering, zonder filter (zie _We nemen De Bestuurskamer met elke aflevering_ in [`beslissingen/importer/`](beslissingen/importer/)).
  - Link: de pagina van de aflevering op `omny.fm`, zoals `https://omny.fm/shows/de-bestuurskamer/<aflevering>`.
  - Betaalmuur: de feed markeert niets als betaald.
  - Verzoeken: de feed stuurt een `ETag`.
- **`robots.txt`:** op `www.omnycontent.com` staat `Allow: /` voor iedereen.
- **Voorwaarden:** de voorwaarden van Omny Studio (artikel 7.1) verbieden "data mining" en "scraping" van hun diensten.
  De voorwaarden van Audiohuis verbieden geautomatiseerd ophalen zonder toestemming.
  Of dit voor een openbare RSS-feed geldt, is niet duidelijk (zie _We nemen de feed van De Bestuurskamer ondanks de voorwaarden_ in [`beslissingen/importer/`](beslissingen/importer/)).
- **Beschrijving:** in het register staat de eerste zin van de tekst van de maker uit het kanaal van de feed, zonder de HTML; de hele tekst is langer dan 300 tekens.
- **Meer tonen:** alleen met toestemming van de maker; het artwork en de beschrijving of shownotes van een aflevering bewaren we niet.
- **Besluit: nemen.**
  De algemeen directeur van de club is een van de vaste stemmen, de podcast heeft een pagina per aflevering en `robots.txt` laat ons de feed lezen.

### De Derde Helft

- **Domein:** niet in het register; de feed staat bij Omny.
- **Soort:** podcast van Tonny Media over de hele Eredivisie, wekelijks
- **Feed:** `https://www.omnycontent.com/d/playlist/9a879009-9913-4c6a-9792-b2b70034bb74/7b84520e-7508-49a0-8ecf-b2f300fd71e6/96592ae8-41b5-4583-b9ab-b2f300fd720c/podcast.rss`
  - Werkt: ja, RSS 2.0 met 585 afleveringen op 19 december 2026; de nieuwste is van 14 december 2026, de oudste van 8 augustus 2018 (tijden in UTC).
  - Over sc Heerenveen: 1 van de 585 titels noemt de club, en 21 afleveringen noemen haar in de titel of de beschrijving.
- **`robots.txt`:** op `www.omnycontent.com` staat `Allow: /` voor iedereen.
- **Besluit: afwijzen.**
  Het is een podcast over de hele Eredivisie en bijna niet over sc Heerenveen.

### NOS Voetbalpodcast

- **Domein:** `podcast.npo.nl`
- **Soort:** podcast over het hele betaalde voetbal
- **Feed:** `https://podcast.npo.nl/feed/nos-voetbalpodcast.xml`
  - Werkt: ja, RSS 2.0 met 664 afleveringen; de nieuwste is van 23 oktober 2026, de oudste van 13 augustus 2018.
  - Over sc Heerenveen: 5 van de 664 noemen Heerenveen in de titel of de beschrijving.
  - Link: het element `link` is het MP3-bestand, dus geen pagina van de aflevering.
- **`robots.txt`:** laat ons de feed toe.
- **Besluit: afwijzen, voor nu.**
  De podcast gaat zelden over de club, en zonder pagina van de aflevering verwijzen we alleen naar een bestand.

## Wikipedia, voor de wedstrijden

De wedstrijden en de stand komen niet van een mediabron maar van Wikipedia, vooral de Nederlandse, onder CC BY-SA 4.0 (zie [`beslissingen/importer/`](beslissingen/importer/)).
De import leest per seizoen vier pagina's van de Nederlandse Wikipedia, en de bronvermelding op de pagina's met wedstrijden noemt elke pagina die hij las:

- `Eredivisie <seizoen> (mannenvoetbal)`: de stand;
- `Eredivisie <seizoen> (mannenvoetbal)/Wedstrijden`: het programma en de uitslagen van de competitie, van sc Heerenveen en van de andere clubs;
- `KNVB Beker <seizoen> (mannen)`: de bekerwedstrijden;
- `Play-offs Nederlands voetbal <jaar>`: de play-offs voor de Conference League (vanaf 2020/21) of de Europa League (daarvoor), met het jaar waarin het seizoen eindigt.
  Die pagina komt pas in mei, en de bronvermelding noemt hem alleen als sc Heerenveen meespeelde.
- `2012–13 UEFA Europa League qualifying (third and play-off round matches)` op de Engelse Wikipedia: de vier Europa League-wedstrijden van 2012/13, die de Nederlandse pagina's alleen met de score hebben.
  De bronvermelding noemt hem "Engelse Wikipedia".
- Voor 2007/08 tot en met 2009/10 zes pagina's met blokken `football box`, samen 63 wedstrijden: `Play-offs Nederlands voetbal 2008` en `KNVB Beker 2008/09 (mannen)` op de Nederlandse Wikipedia, en `2007–08 UEFA Cup first round`, `2008–09 UEFA Cup first round`, `2008–09 UEFA Cup group stage` en `2009–10 SC Heerenveen season` op de Engelse.
  De import mag sinds 9 november 2026 elke taal van Wikipedia lezen onder een geschikte CC-licentie, en de bronvermelding noemt de taal.
  Deze opdracht schrijft voor deze seizoenen geen stand.
- `Eredivisie 2007/08 (mannenvoetbal)` en `KNVB Beker 2007/08 (mannen)` op de Nederlandse Wikipedia: de 34 competitiewedstrijden en de 2 bekerwedstrijden van 2007/08, uit de tabellen per ronde, en de uitslagen van alle clubs in de competitie.
- `Eredivisie 2008/09 (mannenvoetbal)` en `Eredivisie 2009/10 (mannenvoetbal)` op de Nederlandse Wikipedia: alleen de uitslagen van alle clubs in de competitie, uit de tabellen per ronde onder `Programma`.
- `Sc Heerenveen in het seizoen 2008/09 (mannen)` op de Nederlandse Wikipedia: de 34 competitiewedstrijden van 2008/09, uit de tabel `Eredivisie`, met de doelpuntenmakers zonder minuut.
- `Eerste divisie 1992/93 (nacompetitie)/Wedstrijden` op de Nederlandse Wikipedia: onze vier wedstrijden van de nacompetitie van 1993, met doelpuntenmakers, toeschouwers en scheidsrechter.
  De bronvermelding noemt hem "Nacompetitie 1992/93".

De uitslagen van de andere clubs bewaren we ook, in de tabel `league_results`: de ronde, de dag, de twee clubs en de doelpunten van allebei, voor de stand over de laatste wedstrijden.
Een andere pagina is er niet voor nodig.

Van elke wedstrijd nemen we alleen de feiten: de namen, de stand, de minuten van de doelpunten, het stadion en de aftrap.
Het verslag van de NOS in het sjabloon van de play-offs nemen we niet mee.

## TheStatsAPI, voor de wedstrijdverslagen

TheStatsAPI is geen mediabron maar een dienst met gegevens over wedstrijden.
Hij staat niet in het register en draait niet mee in de import van de feeds.

- **Soort:** gegevens over wedstrijden, betaald.
- **Wat we ervan gebruiken:** bestanden van 2020/21 tot en met 2025/26, die eenmalig zijn opgehaald.
  De importer leest ze uit de map in `THESTATSAPI_FOLDER` en roept de API niet aan.
  Er is geen abonnement.
  De service heeft sc Heerenveen pas vanaf september 2020 en kent niet elke wedstrijd.
- **Wat we tonen:** de opstellingen, wissels, kaarten en assists, en de cijfers van de wedstrijd van de twee clubs.
  Een wedstrijd met een verslag van iemand anders houdt dat verslag.
  Onder een pagina met deze gegevens noemt de bronvermelding TheStatsAPI, en ook de pagina _Bronnen_ op de site zegt het.
- **Voorwaarden:** we mogen de gegevens op onze eigen site tonen.
  De licentie is niet overdraagbaar, verbiedt een sublicentie en verbiedt publicatie in bulk als dataset.
  De gegevens vallen daarom niet onder CC BY-SA 4.0: wie ze wil overnemen, heeft zelf een licentie van TheStatsAPI nodig.
  Ze komen ook niet in de repository, die openbaar is.
- **Besluit: nemen.**
  Wikipedia heeft deze gegevens niet, en met de hand overnemen kost de redactie ongeveer een kwartier per wedstrijd.
  Zie de beslissingen over TheStatsAPI in [`beslissingen/importer/`](beslissingen/importer/).
