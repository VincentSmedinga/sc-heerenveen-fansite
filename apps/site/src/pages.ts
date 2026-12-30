/*
 * The pages of the site that a search engine may find, with the description that goes in the
 * `meta description` and in the Open Graph tags. This module imports nothing, so the smoke test
 * can use it too. The sitemap lists these pages. A new page is a line here, and sitemap.test.ts
 * fails until it is (or until it is named as an exception there).
 */

export const siteName = 'sc Heerenveen Fansite'

export const pages = [
  {
    description: 'Alles over sc Heerenveen op één plek: koppen, wedstrijden en spelers, voor fans door fans.',
    path: '/',
  },
  {
    description:
      'Alle koppen over sc Heerenveen die we hebben, de nieuwste eerst, met een filter per bron, een artikel van de redactie en de nieuwste podcasts.',
    path: '/nieuws',
  },
  {
    description:
      'Het programma, de uitslagen en de stand van sc Heerenveen dit seizoen, met de bron erbij: de Nederlandse Wikipedia.',
    path: '/wedstrijden',
  },
  {
    description:
      'Het verloop van dit seizoen: de plek, de punten, de reeksen en de uitschieters. Bron: de Nederlandse Wikipedia.',
    path: '/wedstrijden/verloop',
  },
  {
    description:
      'De grootste uitslagen, de langste reeksen en de mijlpalen van sc Heerenveen. Bron: Wikipedia en het archief van de Fansite.',
    path: '/wedstrijden/records',
  },
  {
    description:
      'Elk seizoen van sc Heerenveen sinds 1990/91 naast elkaar, met de hoofdtrainers. Bron: Wikipedia en het archief van de Fansite.',
    path: '/wedstrijden/historie',
  },
  {
    description:
      'De eindstanden van alle Eredivisieseizoenen van sc Heerenveen sinds 1990/91 opgeteld, met een rij per club. Bron: Wikipedia.',
    path: '/wedstrijden/historie/eredivisie',
  },
  {
    description:
      'Elk seizoen van sc Heerenveen sinds 1990/91: de plek, winst, gelijk, verlies en doelpunten. Bron: Wikipedia en het archief van de Fansite.',
    path: '/wedstrijden/historie/seizoenen',
  },
  {
    description:
      'Hoe ver sc Heerenveen sinds 1990/91 kwam in de KNVB Beker, seizoen voor seizoen. Bron: Wikipedia en het archief van de Fansite.',
    path: '/wedstrijden/beker',
  },
  {
    description:
      'De Europese seizoenen van sc Heerenveen sinds 1990/91, en onze uitslagen per land. Bron: Wikipedia en het archief van de Fansite.',
    path: '/wedstrijden/europa',
  },
  {
    description:
      'Hoe vaak we wonnen en verloren, thuis en uit, na het eerste doelpunt en na de rust. Bron: de Nederlandse Wikipedia.',
    path: '/wedstrijden/resultaten',
  },
  {
    description:
      'De uitslagen van sc Heerenveen sinds 1990/91: gewonnen, gelijk en verloren, thuis en uit. Bron: Wikipedia en het archief van de Fansite.',
    path: '/wedstrijden/resultaten/alle',
  },
  {
    description:
      'Elke uitslag van sc Heerenveen sinds 1990/91, met hoe vaak die voorkwam. Bron: Wikipedia en het archief van de Fansite.',
    path: '/wedstrijden/resultaten/alle/uitslagen',
  },
  {
    description:
      'Wanneer sc Heerenveen dit seizoen scoorde, hoe vaak we de nul hielden en de strafschoppen. Bron: de Nederlandse Wikipedia.',
    path: '/wedstrijden/doelpunten',
  },
  {
    description:
      'De doelpunten van sc Heerenveen sinds 1990/91 per kwartier, de nul en de strafschoppen. Bron: Wikipedia en het archief van de Fansite.',
    path: '/wedstrijden/doelpunten/alle',
  },
  {
    description:
      'De toeschouwers en de scheidsrechters van sc Heerenveen dit seizoen, met de bron erbij: de Nederlandse Wikipedia.',
    path: '/wedstrijden/rondom',
  },
  {
    description:
      'De toeschouwers en de scheidsrechters van sc Heerenveen sinds 1990/91. Bron: Wikipedia en het archief van de Fansite.',
    path: '/wedstrijden/rondom/alle',
  },
  {
    description:
      'De scheidsrechters van de wedstrijden van sc Heerenveen in Nederland sinds 1990/91. Bron: Wikipedia en het archief van de Fansite.',
    path: '/wedstrijden/rondom/scheidsrechters/nederland',
  },
  {
    description:
      'De scheidsrechters van de Europese wedstrijden van sc Heerenveen sinds 1990/91. Bron: Wikipedia en het archief van de Fansite.',
    path: '/wedstrijden/rondom/scheidsrechters/europa',
  },
  {
    description:
      'De stadions waar sc Heerenveen sinds 1990/91 niet thuis speelde, met het aantal wedstrijden. Bron: Wikipedia en het archief van de Fansite.',
    path: '/wedstrijden/rondom/stadions',
  },
  {
    description: 'De selectie van sc Heerenveen dit seizoen, met de spelers per positie en de bron erbij: Wikipedia.',
    path: '/spelers',
  },
  {
    description:
      'De doelpuntenmakers, assists en invallers van sc Heerenveen dit seizoen, met de bron erbij: de Nederlandse Wikipedia.',
    path: '/spelers/doelpunten',
  },
  {
    description:
      'De records van de spelers van sc Heerenveen sinds 1990/91: uitschieters, leeftijd en snelheid. Bron: Wikipedia en het archief van de Fansite.',
    path: '/spelers/records',
  },
  {
    description:
      'De doelpuntenmakers van sc Heerenveen sinds 1990/91, met de doelpunten per land. Bron: Wikipedia en het archief van de Fansite.',
    path: '/spelers/doelpunten/alle',
  },
  {
    description:
      'Iedereen die sinds 1990/91 voor sc Heerenveen scoorde, met de jaren bij de club. Bron: Wikipedia en het archief van de Fansite.',
    path: '/spelers/doelpunten/doelpuntenmakers',
  },
  {
    description:
      'Elke keer dat een speler van sc Heerenveen sinds 1990/91 twee keer of vaker scoorde. Bron: Wikipedia en het archief van de Fansite.',
    path: '/spelers/doelpunten/meerdere-doelpunten',
  },
  {
    description:
      'Iedereen die sinds 1990/91 een strafschop benutte voor sc Heerenveen, met het aantal. Bron: Wikipedia en het archief van de Fansite.',
    path: '/spelers/doelpunten/strafschoppen',
  },
  {
    description:
      'De doelpunten van sc Heerenveen sinds 1990/91 per land van de doelpuntenmaker. Bron: Wikipedia en het archief van de Fansite.',
    path: '/spelers/doelpunten/landen',
  },
  {
    description:
      'Iedereen die sinds 1990/91 een zege van sc Heerenveen besliste, met die wedstrijden. Bron: Wikipedia en het archief van de Fansite.',
    path: '/spelers/doelpunten/matchwinnaars',
  },
  {
    description:
      'Hoe de selectie veranderde: leeftijd, topscorers en trouwe spelers. Bron: Wikipedia en het archief van de Fansite.',
    path: '/spelers/selecties',
  },
  {
    description:
      'De clubtopscorer van sc Heerenveen in elk seizoen sinds 1990/91, het nieuwste bovenaan. Bron: Wikipedia en het archief van de Fansite.',
    path: '/spelers/selecties/clubtopscorers',
  },
  {
    description:
      'Iedereen die sinds 1990/91 in de selectie van sc Heerenveen stond, met de meeste seizoenen bovenaan. Bron: Wikipedia en het archief van de Fansite.',
    path: '/spelers/selecties/seizoenen',
  },
  {
    description:
      'Alle spelers die ooit in de selectie van sc Heerenveen stonden, op achternaam, met hun linie en jaren. Bron: Wikipedia en sc Heerenveen Fansite.',
    path: '/spelers/overzicht',
  },
  {
    description:
      'De minuten, opstellingen, wissels en kaarten van de spelers van sc Heerenveen dit seizoen, uit de wedstrijdgegevens.',
    path: '/spelers/speeltijd',
  },
  {
    description:
      'Alle spelers van sc Heerenveen dit seizoen in één tabel, met hun wedstrijden, minuten, wissels, doelpunten, assists en kaarten, uit de wedstrijdgegevens.',
    path: '/spelers/speeltijd/alle-spelers',
  },
  {
    description:
      'Alle spelers die ooit in de selectie van sc Heerenveen stonden, per land, met hun linie en jaren. Bron: Wikipedia en sc Heerenveen Fansite.',
    path: '/spelers/overzicht/land',
  },
  {
    description:
      'Alle clubs waar sc Heerenveen tegen speelde, met hoe vaak we wonnen en verloren, en de bronnen erbij: Wikipedia en de sc Heerenveen Fansite.',
    path: '/tegenstanders',
  },
  {
    description:
      'Alle afleveringen van de podcasts over sc Heerenveen op één plek, met een link naar de pagina van de aflevering.',
    path: '/nieuws/podcasts',
  },
  {
    description:
      'De artikelen van de redactie van de sc Heerenveen Fansite, de nieuwste eerst, met de eerste alinea erbij.',
    path: '/redactie',
  },
  {
    description: 'De media waar we het nieuws over sc Heerenveen vandaan halen, met een link naar elk.',
    path: '/bronnen',
  },
  {
    description:
      'Schrijf de redactie van de sc Heerenveen Fansite: een vraag, een fout, een bron of een bericht dat weg moet.',
    path: '/contact',
  },
  {
    description:
      'Wie we zijn en hoe we werken. Een site van fans, voor fans, zonder advertenties en zonder winstoogmerk.',
    path: '/over-ons',
  },
  {
    description:
      'Het hoofdstuk voor fans: de spellen, zoals een voorspelling van de uitslag en een cijfer voor de spelers, en een eigen account.',
    path: '/fans',
  },
  {
    description:
      'Fan ’e tribune: de stukjes die fans schrijven bij een wedstrijd of een speler, de nieuwste bovenaan, en hoe je zelf een stukje schrijft.',
    path: '/fans/fan-e-tribune',
  },
  {
    description:
      'De spelregels van de Foarsizzing: wat je voorspelt, tot wanneer en hoe de punten tellen, met een voorbeeld.',
    path: '/fans/foarsizzing/spelregels',
  },
  {
    description: 'De spelregels van de Útblinker: wie een cijfer geeft, tot wanneer en wie de uitblinker is.',
    path: '/fans/utblinker/spelregels',
  },
  {
    description:
      'De spelregels van Fjouwer: hoe je vier spelers kiest, wat de punten zijn en wat niet telt, met voorbeelden.',
    path: '/fans/fjouwer/spelregels',
  },
  {
    description:
      'De spelregels van Fan ’e tribune: wat je als fan mag schrijven bij een wedstrijd of een speler, en hoe vaak.',
    path: '/fans/fan-e-tribune/spelregels',
  },
  {
    description:
      'De Fankwis: elke maand tien vragen over sc Heerenveen, en de quizzen van de Fansite van 2001 tot 2005 om na te spelen.',
    path: '/fans/fankwis',
  },
  {
    description: 'Wat we met gegevens doen: niemand volgen en niets van een ander domein.',
    path: '/privacy',
  },
  {
    description: 'Wat we beloven over toegankelijkheid, wat we er al voor doen en hoe je een probleem meldt.',
    path: '/toegankelijkheid',
  },
  {
    description: 'Wat er nieuw is op de sc Heerenveen Fansite, per versie: wat je er nu kunt vinden en doen.',
    path: '/updates',
  },
] as const

export type PagePath = (typeof pages)[number]['path']

/**
 * The picture that a shared link shows. It is a file of our own, made by
 * scripts/make-share-image.js. The pages of a player and of a match have a picture of their
 * own instead (see src/player-share-image.ts and src/match-share-image.ts), and fall back to
 * this one.
 */
export const shareImage = {
  alt: 'Het schild van de sc Heerenveen Fansite: blauwe en witte Friese banen met een rood pompeblêd.',
  height: 630,
  path: '/share-image.png',
  width: 1200,
} as const
