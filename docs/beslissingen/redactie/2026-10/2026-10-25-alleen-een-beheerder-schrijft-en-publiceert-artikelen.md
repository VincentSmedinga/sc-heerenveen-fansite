# Alleen een beheerder schrijft en publiceert artikelen

- **Datum:** 25 oktober 2026
- **Besluit:** alleen een beheerder schrijft en publiceert artikelen, op `/beheer/artikelen`.
  Een moderator verbergt berichten, maar schrijft niet.
  Elke pagina en elke actie van de artikelen vraagt `requireRole('beheerder')`, en voor een moderator is de pagina "niet gevonden".
  Het beheer verwijst een moderator ook niet naar de pagina: `/beheer` toont de link alleen aan een beheerder.
- **Waarom:** de redactie is nog klein, en een artikel staat onder onze naam.
  Een aparte rol voor vrijwilligers die schrijven, met een controlestap erbij, komt met #40.
- **Alternatieven:** ook moderators laten schrijven (een grotere groep zonder controlestap); een nieuwe rol `redacteur` nu al (meer werk dan de lancering vraagt).
- **Later:** zie _Het beheer kent drie rollen: eigenaar, redacteur en auteur_ in `site/` (12 november 2026): de eigenaar en een redacteur schrijven en publiceren elk artikel; een auteur schrijft alleen zijn eigen artikelen en publiceert niet.
- **Later:** zie _Een auteur publiceert en trekt zijn eigen artikelen in_ in `site/` (12 november 2026): een auteur publiceert en trekt zijn eigen artikelen nu zelf in.
