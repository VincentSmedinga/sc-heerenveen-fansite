# Een supporter maakt een account met een schermnaam en een e-mailadres

- **Datum:** 20 november 2026
- **Besluit:** aanmelden vraagt alleen een schermnaam en een e-mailadres (#1446).
  Het adres wordt bewezen met een link en een code per e-mail.
- **Waarom:** de oude Fansite bewees een adres ook met een gemailde code, en vroeg daarna een wachtwoord en persoonlijke gegevens.
  Die laatste twee hebben we niet nodig.
  De code helpt op een telefoon waar de mail in een andere app opent.
- **Alternatieven:** ook een naam, woonplaats of geboortedatum vragen (gegevens zonder doel); alleen een link zonder code (lastig als de mail op een ander apparaat binnenkomt).

- **Datum:** 20 november 2026
- **Besluit:** één account per bevestigd e-mailadres, zonder verdere controle op dubbele accounts.
  De site bewaart geen IP-adressen.
- **Waarom:** zonder prijzen levert een tweede account weinig op.
  Drie goedkope drempels zijn genoeg: limieten op aanmelden, de regel dat een cijfer alleen telt van een account dat voor de aftrap bestond (bij de Uitblinker), en een redactie die nieuwe accounts ziet.
- **Alternatieven:** IP-adressen of kenmerken van de browser bewaren (past niet bij de belofte dat we bezoekers met rust laten).

- **Datum:** 20 november 2026
- **Besluit:** de tabellen van supporters staan los van die van het beheer: `supporters`, `supporter_login_links`, `supporter_sessions` en `supporter_login_attempts`.
  De code van het inloggen is gedeeld (#1486), met de instelling `supporterKind` in `apps/site/src/fans/supporter-login.ts`.
  `requireSupporter` in `apps/site/src/fans/require-supporter.ts` is de ene controle voor een ingelogde supporter, en `src/fans/routes.test.ts` loopt elke pagina en actie onder `/fans` langs.
- **Waarom:** een supporter mag nooit per ongeluk bij het beheer komen, en twee kopieën van dezelfde beveiligingscode lopen uit elkaar.
- **Alternatieven:** één tabel met een rol "supporter" (één fout in een controle geeft toegang tot het beheer); de code kopiëren.

- **Datum:** 20 november 2026
- **Besluit:** een aanmelding die nog niet is bevestigd, is een rij in `supporter_login_links` zonder account, met het adres, de schermnaam en de genormaliseerde vorm.
  Het account komt pas in `supporters` bij de knop achter de link of bij de juiste code.
  Na 15 minuten haalt het volgende verzoek de rij weg.
  Een schermnaam is uniek in `supporters`, niet bij de aanmeldingen: wie als tweede bevestigt, hoort dat de naam intussen bezet is en kiest een andere.
- **Waarom:** zo laat een aanmelding zonder bevestiging niets achter, en houdt niemand een naam vast met een adres dat hij niet heeft.
  De link en de code werken dan precies als bij het inloggen, met dezelfde code.
- **Alternatieven:** het account meteen maken met een vlag "onbevestigd" (laat een rij achter en houdt de naam vast); een vijfde tabel voor aanmeldingen (het issue vraagt vier tabellen, en de rij lijkt op een inloglink).
- **Later:** sinds _De import ruimt ongebruikte accounts van supporters op_ (21 november 2026) haalt ook de import een verlopen onbevestigde aanmelding weg, bij elke run, zodat het adres er niet blijft staan tot er een volgend verzoek komt.

- **Datum:** 20 november 2026
- **Besluit:** meldt een adres zich aan dat al een account heeft, dan krijgt het de mail om in te loggen, met een link naar dezelfde bevestigingspagina.
  Die pagina toont dan Inloggen in plaats van Bijna klaar.
  De schermnaam van het formulier telt dan niet.
- **Waarom:** het formulier zegt zo niet wie een account heeft, en wie zich vergist, komt toch binnen.
  De pagina voor het inloggen komt pas met #1448.
- **Alternatieven:** niets mailen (de supporter wacht dan op een mail die niet komt); een eigen pagina voor het inloggen in dit issue (dat is #1448).
- **Later:** sinds #1448 gaat de link in die mail naar `/fans/inloggen/bevestigen`, de pagina van het inloggen, met Bijna klaar en de schermnaam.
  Een oudere link naar de bevestigingspagina van het aanmelden stuurt daarheen door.
  Een geblokkeerd account krijgt die mail nu ook, want het kan inloggen.

- **Datum:** 20 november 2026
- **Besluit:** de genormaliseerde vorm van een schermnaam is in kleine letters, zonder accenten, zonder spaties, `-` en `_`, met tekens die op elkaar lijken als één teken: 0 als o, 1 en i als l, 3 als e, 4 als a, 5 als s, 7 als t, rn als m en vv als w.
  Letters als ø, ß en æ worden o, ss en ae.
  Een schermnaam heeft alleen letters uit het Latijnse alfabet (Latin-1 en Latin Extended-A, met Ș en Ț), cijfers, enkele spaties, `-` en `_`.
- **Waarom:** "Tjalle99", "tjálle 99" en "TJALLE_99" zien er in een ranglijst hetzelfde uit, en "Heer3nveen" leest als de club.
  Dezelfde vorm vergelijkt ook met de lijst van geweigerde namen.
- **Alternatieven:** alleen hoofdletters en accenten gelijk maken (een nul voor een o gaat er dan door); de tabel met verwarrende tekens van Unicode (groot, en voor Latijnse letters alleen is een korte lijst genoeg).
- **Later:** zie _Een schermnaam mag een punt hebben, maar niet aan het begin of het einde_ (21 december 2026, #2276): een punt mag ook, en valt in de genormaliseerde vorm weg.

- **Datum:** 20 november 2026
- **Besluit:** het plafond van 30 aanmeldingen geldt per uur van de klok, voor de hele site, en telt ook een aanmelding van een bekend adres.
  Elke aanmelding is een rij in `supporter_login_attempts` zonder adres, met alleen de tijd, die na dat uur weggaat.
  De eerste aanmelding boven het plafond houdt haar rij, als teken dat de redactie dat uur haar ene mail al kreeg.
- **Waarom:** een uur van de klok maakt "tot het uur om is" eenduidig, en een rij zonder adres bewaart niets over een persoon.
  Een bekend adres telt mee, zodat het plafond niet verraadt wie een account heeft.
- **Alternatieven:** een schuivend uur (dan komt de mail aan de redactie bij een lange golf meer dan één keer); de rijen met adres een uur bewaren (het issue zegt 15 minuten).

- **Datum:** 20 november 2026
- **Besluit:** alle meldingen op de pagina's van het aanmelden zijn de Notice van het designsysteem: de melding van een limiet, het welkom na de bevestiging en "Geen mail?".
  Er zijn geen groene of rode meldingsvlakken.
  Een fout in een veld staat in de ErrorSummary en bij het veld, met dezelfde tekst.
- **Waarom:** het ontwerp van het hoofdstuk Fans gebruikt één rustige soort melding, en de Notice heeft `role="status"`, zodat een schermlezer de melding van een limiet hoort.
- **Alternatieven:** een groen vlak voor wat lukte en een rood vlak voor een limiet (meer kleur dan het ontwerp wil, en een limiet is geen fout van de supporter).
- **Later:** de onderdelen van Fans heten nu Foarsizzing (was Prognose), Útblinker (was Uitblinker), Fankwis (was Fantest) en Fan ’e tribune (was Van de tribune); zie _De onderdelen van Fans hebben Friese namen: Foarsizzing, Útblinker, Fjouwer, Fankwis en Fan ’e tribune_ en _De adressen van de onderdelen van Fans volgen hun Friese namen_.
