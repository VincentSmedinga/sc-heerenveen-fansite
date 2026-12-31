# @fansite/shared

Hulpfuncties die de site en de importer allebei gebruiken.
De naam is voorlopig.
De keuzes over de hosting en de adressen staan in [`docs/beslissingen/hosting-en-data/`](../../docs/beslissingen/hosting-en-data/).

## Omgevingsvariabelen controleren

`parseEnv` controleert bij het opstarten de omgevingsvariabelen met een Zod-schema.
Ontbreekt er een variabele of klopt een waarde niet, dan stopt de app met één foutmelding die ze allemaal noemt.
Een lege waarde telt als ontbrekend, en de foutmelding herhaalt nooit een waarde: het kan een geheim zijn.

```ts
import { parseEnv } from '@fansite/shared/env'
import * as z from 'zod'

export const env = parseEnv(
  z.object({
    DATABASE_URL: z.url(),
  }),
  process.env,
)
```

Elke variabele staat ook in [`.env.example`](../../.env.example), met een regel uitleg.

## De tijd van de dag

`formatTime` (`@fansite/shared/time`) schrijft een moment als de tijd van de dag in Nederlandse tijd: "20:00", van een klok van 24 uur en zonder "uur".
Een pagina of een mail die een moment als tijd laat zien, gebruikt deze functie (#2169).
Een vaste tijd in een zin, zoals "om 00:00", staat als tekst in de code.

## Mail versturen

`sendMail` (`@fansite/shared/mail`) verstuurt een mail via de mailserver van de hosting, met TLS.
Elke mail heeft platte tekst.
Een mail kan daarnaast HTML en bijlagen hebben.
De site mailt er het contactformulier en de inloglink mee, en de importer de melding dat een import blijft falen (zie de README van de importer).
`readMailEnv` en `readAlertEnv` (`@fansite/shared/mail-env`) lezen de instellingen: `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD`, `MAIL_FROM` en `ALERT_MAIL_TO`.
De README van de site beschrijft hoe `sendMail` werkt.
`verifyMail` logt op de mailserver in en sluit de verbinding weer, zonder te mailen; `readMailCheckEnv` eist alle instellingen van een melding.
De tests van alles wat mailt, gebruiken de mailserver van `@fansite/shared/test-mail-server`.

`frameMail` (`@fansite/shared/mail-frame`) zet een mail in het kader van de huisstijl (#2851).
Je geeft het onderwerp, de omgeving (`SITE_ENV`) en de blokken van de tekst, en krijgt `subject`, `text`, `html` en `attachments` voor `sendMail`:

```ts
await sendMail({
  ...frameMail({
    blocks: [
      { text: 'Een alinea.', type: 'paragraph' },
      { href: 'https://sc.heerenveen.org/beheer', text: 'Naar het beheer', type: 'link' },
    ],
    environment: 'production',
    subject: 'Een onderwerp',
  }),
  to: 'iemand@example.org',
})
```

De blokken zijn:

- `paragraph`, met `quiet` voor een bijzaak, `lead` voor een vette eerste zin en `link` erachter;
- `heading`, `link` en `table`;
- `button` met `address` erna: de knop, en het volledige adres als tekst voor als de knop niet werkt;
- `code`, `fields` (wat een bezoeker invulde) en `list` (een genummerde lijst).

`plain` geeft een `paragraph` of `button` in platte tekst andere woorden, waar die geen knop heeft.
De kop is het onderwerp zonder de omgeving, of `heading`.
Buiten productie komt de regel "Omgeving: …" er vanzelf bij, behalve met `environmentLine: false`.
Het kader escapet alle tekst.
De kleuren staan als vaste waarden in `mail-frame.ts`, en een test houdt ze gelijk aan de design tokens.

## De regels van de wedstrijdgegevens

`checkMatchRecord` (`@fansite/shared/match-record`) neemt wedstrijdgegevens (de spelers van beide teams, de wissels, de kaarten, de gemiste strafschoppen, de doelpunten en, bij een beker, de schoten van de strafschoppenserie, die met de uitslag van de serie van de wedstrijd kloppen) met de gegevens van de wedstrijd en geeft de fouten en de waarschuwingen terug, elk met een `code`, een `place` (het onderdeel en de rij) en een Nederlandse `message`.
`blockingIssues` zegt welke fouten het opslaan tegenhouden: bij status `klaar` alle, bij `bezig` alleen die van de opbouw van de gegevens.
`minutesPlayed` rekent de minuten van een speler uit de wissels en de rode kaarten, en `playedMatch` zegt of hij speelde.
Een wissel in minuut 46, 91 of 106 telt daarbij als een wissel in de rust ervoor, dus als 45, 90 of 105 (`countedSubstitutionMinute`).
Een rode kaart telt op de ingevulde minuut.
`minutesPlayed` geeft `undefined` voor een speler in een wissel of met een rode kaart zonder minuut.
`formationProblem` keurt een formatie, zoals `4-3-3`: getallen met een koppelteken ertussen die samen tien zijn, en `formationChoices` is de lijst met de gebruikelijke formaties.
De functies gebruiken geen database; `@fansite/db/match-records` (`recordForRules`, `matchForRules`) zet opgeslagen wedstrijdgegevens in de vorm die ze lezen.
De regels staan in _De regels voor een verslag staan op één plek, in `packages/shared`_ in [`docs/beslissingen/hosting-en-data/`](../../docs/beslissingen/hosting-en-data/).

## De landcodes

`@fansite/shared/countries` heeft de landcodes van twee letters die een persoon kan hebben (`countryCodes`), en `isCountryCode`.
Het zijn de 249 codes van ISO 3166-1 die in gebruik zijn, en `XK` voor Kosovo.
De importer zet er de nationaliteiten van Wikidata mee om, en het beheer maakt er de keuzelijst van het land van (#1051).
Een land dat niet meer bestaat, zoals Joegoslavië, heeft hier geen code.
