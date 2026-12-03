import type { ReleaseNotes } from './updates'

/**
 * What changed for visitors in each version, in Dutch: one short line per change, as a visitor
 * notices it. The page Updates and its feed show a version once CHANGELOG.md has it, so lines
 * may be written before the release. A version without lines isn't shown. The skill
 * `.claude/skills/release-notes` says how to write them, and who writes them and when.
 */
export const releaseNotes: ReleaseNotes = {
  '0.1.0': [
    'Op home: het nieuws over onze club van de afgelopen week.',
    'Koppen van LC en VI met dag en tijd. Alleen voor abonnees? Staat erbij.',
    'Onze bronnen: welke media we volgen.',
    'Menu bovenaan: Nieuws, Onze bronnen en Forum.',
    'Onderaan: Over ons, met wie we zijn, hoe we werken en privacy.',
    'Updates: per versie wat er veranderd is, ook als RSS-feed.',
    'Licht of donker, net als je telefoon of computer.',
  ],
  '0.2.0': [
    'Op home: het nieuws van de afgelopen twee weken, de nieuwste podcasts en de laatste discussies van het forum.',
    'Podcasts: Omroep Abe en Radio Camataru. Kies een podcast, blader door de afleveringen en zie seizoen, nummer en lengte.',
    'Contact: schrijf de redactie met een formulier.',
    'Menu bovenaan: Nieuws, Podcasts en Forum. Onderaan: Over ons, Contact, Bronnen, Privacy, Toegankelijkheid en Updates.',
    'Licht of donker: kies zelf, onderaan de pagina.',
    'Site op je beginscherm gezet? Trek de pagina omlaag om te verversen.',
    'Toegankelijkheid: wat we beloven, wat we doen en hoe je een probleem meldt.',
  ],
  '0.3.0': [
    'Op home: de laatste wedstrijden en de stand in de Eredivisie.',
    'Wedstrijden: het programma, de uitslagen met doelpuntenmakers, de stand met een balk voor de punten, alle topscorers en wie de nul hield.',
    'Zoeken: vind koppen, podcastafleveringen en artikelen van de redactie.',
    'Nieuwe bronnen: NOS Voetbal, Algemeen Dagblad, ESPN en Omrop Fryslân.',
    'Van de redactie: eigen artikelen, op een eigen pagina en op home.',
    'Onze bronnen: lees waarom we iets wel of niet tonen.',
    'Bezoeken tellen we anoniem: zonder cookies en zonder je te volgen.',
    'Diverse verbeteringen in de vormgeving.',
  ],
  '0.4.0': [
    'Op wedstrijden: kies een seizoen en blik terug, met de eindstand en alle uitslagen van eerste tot laatste wedstrijd.',
    'Meer cijfers over het seizoen: onze plek in de competitie, reeksen en de laatste vijf wedstrijden, thuis en uit, de uitersten, het verloop en hoe wedstrijden verlopen.',
    'Doelpunten per kwartier, en bij de doelpuntenmakers de volledige namen.',
    'Delen? Kaarten met cijfers hebben een knop die er een plaatje van maakt.',
    'Nieuws: rond een wedstrijd ook koppen over de tegenstander.',
    'Over ons: waar onze gegevens vandaan komen en wat er mis kan gaan.',
    'Licht of donker: de knop staat nu bovenin.',
  ],
  '0.5.0': [
    'Nieuw: Cijfers, met de getallen van het seizoen in kaarten. Kies alle wedstrijden of alleen de Eredivisie, en een seizoen.',
    'Op Spelers: de topscorers, de bijzondere doelpunten en wie evenveel doelpunten maakte, op één regel.',
    'Tegenstanders: kies een club en zie onze uitslagen tegen hen, thuis en uit, met de topscorers tegen die club en de wedstrijden die nog komen.',
    'Op de pagina van een club: het stadion, ook als het verhuisde, en de eerdere namen van de club.',
    'Op Cijfers: wijs in het verloop van het seizoen een punt op de lijn aan en zie het gemiddelde.',
    'Op Cijfers: het aantal toeschouwers per thuiswedstrijd, als staafgrafiek.',
    'Op wedstrijden: ook de play-offs en de Europa League van eerdere seizoenen.',
    'Nieuws: blader door het archief en kies de bronnen die je wilt zien. Nieuwe bronnen: Rijnmond en De Gelderlander.',
  ],
  '0.6.0': [
    'Nieuw: een pagina per wedstrijd, met de opstelling op het veld, de wissels, de kaarten en de doelpunten.',
    'Wedstrijden vanaf 1990: ook de seizoenen van de Fansite, met de Eerste divisie, de UEFA Cup, de Intertoto Cup en de Champions League.',
    'Nieuw: een pagina per speler, met zijn cijfers per seizoen, zijn loopbaan bij onze club en grafieken.',
    'Spelers staat nu in het menu: de selectie van elk seizoen, alle spelers op naam of op land, en zoeken op naam.',
    'Zoeken in wedstrijden: kies een tegenstander, een competitie, een uitslag of een land, of begin met een kant-en-klare vraag. En: wat gebeurde er op deze dag?',
    'Cijfers van wedstrijden: ook over alle seizoenen samen. Met de hoofdtrainers, formaties, scheidsrechters, strafschoppen, elke competitie en Europa per land.',
    'Cijfers van spelers: de topscorers sinds 1990, de clubtopscorer per seizoen, records, invallers die scoorden en doelpunten per linie en per land.',
    'Bij de cijfers: kies Eredivisie, Play-offs, Beker of Europa. Benieuwd naar de wedstrijden achter een getal? Klik door.',
    'Op home: de laatste wedstrijd, en bij de volgende de vorige ontmoeting, de vorm en de scheidsrechter.',
    'Op de pagina van een club: het nieuws over die club, hun plek naast de onze en de toeschouwers bij onze thuiswedstrijden tegen hen.',
  ],
  '0.7.0': [
    'Nieuw: een voorbeschouwing op de pagina van elke wedstrijd die nog komt, met de vorm van beide clubs, de stand, onze eerdere duels en wie onze scorers zijn.',
    'Op Tegenstanders: kies Alle, Thuis of Uit, en spring met de balk Op deze pagina naar waar je wilt zijn. Ook op de pagina van een speler.',
    'Op Het makkelijkst en Het moeilijkst: de clubs thuis en uit, met meer clubs per keer. Een smalle kaart toont de rest achter Toon meer.',
    'In de tabellen: sorteer op elke kolom. De kolommen hebben nu een plaatje in plaats van een letter.',
    'Op de pagina van een wedstrijd: de stand na elk doelpunt, het stadion van die dag en de scheidsrechter. De clubs zijn een link naar hun pagina.',
    'Op home: de wedstrijden van de week zien er uit als op Wedstrijden, met de uitslagen boven de stand.',
    'Op Spelers: de top van het seizoen in vier kleine kaarten, en wie er is gewisseld in de tabel Alle spelers.',
    'Nieuws: nieuwe bronnen. De regionale kranten van DPG Media en Mediahuis, De Flevopost, het Nederlands Dagblad en ESPN. Van de Leeuwarder Courant ook het sportnieuws.',
    'Over ons: zo zet je de site op het beginscherm van je telefoon.',
  ],
  '0.8.0': [
    'Op de pagina van een wedstrijd: de ruststand en de naam van elke speler op het veld. Live meegekeken? De eindstand verschijnt vanzelf.',
    'Spelers: wie er nieuw is en wie wegging. Per speler zijn minuten per seizoen en zijn wedstrijden tegen ons.',
    'Cijfers: duidelijker wat elk getal telt, ook in de Eerste divisie. Ontbreken er gegevens? Dan staat dat erbij.',
    'Past een tabel niet op je scherm? Met Toon meer zie je de andere kolommen.',
    'Wedstrijden: 2006/07 en 2007/08 zijn aangevuld, en de nacompetitie van 1993 staat erbij.',
    'Nieuws: nieuwe bron L1 Nieuws. Een verhaal uit meer kranten van Mediahuis zie je nog maar één keer.',
  ],
  '0.9.0': [
    "Wedstrijden: Cijfers is vervangen door pagina's per thema. In de balk staan Seizoen, Resultaten, Doelpunten, Rondom, Historie en Beker en Europa.",
    'Op Seizoen: hoe ver we kwamen in de beker, in Europa en in de play-offs. In de grafiek staat het seizoen ervoor als stippellijn.',
    'Op Historie: de hoofdtrainers in Seizoen voor seizoen, en onze mijlpalen in de Eredivisie.',
    'Op Resultaten: de uitslagen per dag van de week. Op Doelpunten: de meeste doelpunten in één wedstrijd. Op Rondom: de toeschouwers per seizoen in een grafiek.',
    'Spelers: ook per thema. In de balk staan Doelpunten, Speeltijd, Historie, Overzicht en Zoeken.',
    'Op Doelpunten: records, hattricks, strafschoppen en matchwinnaars. Op Speeltijd: kaarten, doelmannen en wie de hele wedstrijd speelde.',
    'Op Historie van Spelers: waar onze spelers vandaan kwamen door de jaren, en hoe oud de selectie was.',
    'Tot 1995 kreeg je 2 punten voor een zege. Zo tellen de kaarten van die seizoenen nu ook. De bekerrondes van 1990/91 tot 2006/07 hebben nu een naam.',
  ],
}
