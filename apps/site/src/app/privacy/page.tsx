import type { Metadata } from 'next'

import { Card, Heading, Link, Page, Text } from '@fansite/design-system'

import { email } from '#src/contact'
import { pageMetadata } from '#src/metadata'
import { pageAreas } from '#src/page-areas'
import { youtubeTermsHref } from '#src/register'

// Render on each request: the canonical URL and the Open Graph address come from SITE_ENV,
// which the build doesn't know.
export const dynamic = 'force-dynamic'

export const generateMetadata = (): Metadata => pageMetadata('/privacy', 'Privacy')

// What we count, accounts and messages are white cards in the wide column. What the
// hosting and the browser keep, the other sites and the questions stand in the narrow one,
// beside the others on a wide screen and after them on a phone, so the order on a phone is that
// of the code.
const areas = pageAreas({ after: ['side'], main: ['tellen', 'account', 'bericht'] })

const EmailLink = () => (
  <Link href={`mailto:${email}`} icon="envelope">
    {email}
  </Link>
)

/** The text of the part about accounts of supporters (#1456), under its heading. */
const AccountText = () => (
  <>
    <Text>
      Met een account bewaren we je schermnaam, je e-mailadres, wat je in de spellen invult en je verhalen. Ook bewaren
      we de dag waarop je het account maakte en de dag van je laatste bezoek. Je keuzes staan erbij: of je naam in de
      standen staat, of je een herinnering per e-mail wilt, en wanneer je je schermnaam voor het laatst veranderde. Je
      schermnaam is voor de standen. Je e-mailadres is om in te loggen. Alleen de eigenaar van de site kan het zien, en
      we gebruiken het nergens anders voor dan voor de berichten hieronder. De dag van je laatste bezoek gebruiken we om
      accounts te vinden die niemand meer gebruikt.
    </Text>
    <Text>
      Doe je mee aan de Fankwis, dan bewaren we je antwoorden, je score en het moment waarop je ze verstuurde. Speel je
      een maand na die voorbij is, dan bewaren we niets.
    </Text>
    <Text>
      Schrijf je een verhaal voor Fan ’e tribune, dan bewaren we de tekst, bij welke wedstrijd of speler het hoort, hoe
      het ervoor staat en wanneer je het instuurde. Ook tellen we hoe vaak je die dag instuurde. Keurt de redactie je
      verhaal goed, dan kan het op de site staan, met je schermnaam erbij. Je haalt je eigen verhaal zelf weg bij{' '}
      <Link href="/fans/mijn-account">Mijn account</Link>. Moet er een verhaal weg en kun je dat niet zelf, vraag het
      dan met <Link href="/contact?onderwerp=verwijderen">het contactformulier</Link>.
    </Text>
    <Text>
      We bewaren geen IP-adres, geen gegevens over je browser, geen echte naam, geboortedatum of woonplaats, en geen
      wachtwoord. Je logt in met een link of een code die we mailen. Om te voorkomen dat iemand een mailbox volstuurt,
      onthouden we een kwartier lang een code van je adres. Het adres zelf zit er niet in.
    </Text>
    <Text>
      Andere fans zien je schermnaam en je punten in de standen, tenzij je dat uitzet. Een goedgekeurd verhaal staat met
      je schermnaam bij de wedstrijd of de speler, voor iedereen te zien. Verder tonen we alleen cijfers van alle fans
      samen, zonder namen. Een account is een profiel dat je zelf maakt. Wij bouwen er geen over je en voegen het met
      niets samen.
    </Text>
    <Text>
      We bewaren je account tot je het opheft. Gebruik je het twee jaar niet, dan sturen we één bericht, en het account
      verdwijnt 30 dagen later. Log je in die 30 dagen in, dan blijft het. Je blijft ingelogd tot 90 dagen na je laatste
      bezoek, en hoogstens een jaar. Een link of een code uit een mail werkt 15 minuten. Een aanmelding die je niet
      bevestigt, gooien we daarna weg.
    </Text>
    <Text>
      Op <Link href="/fans/mijn-account">Mijn account</Link> zie je alles wat we van je bewaren, en kun je het account
      opheffen. Dan verdwijnen je schermnaam, je e-mailadres en je verhalen, en je sessies en links. Wat je in de
      spellen invulde, blijft zonder naam meetellen in de cijfers van alle fans. Wil je ook dat niet, vraag het dan de
      redactie voordat je opheft.
    </Text>
    <Text>
      Blokkeert de redactie een account, dan zie je dat op Mijn account, met de reden. Verdwijnt zo'n account, dan
      bewaren we 12 maanden een code van het e-mailadres. Daarmee weigeren we alleen dat hetzelfde adres opnieuw een
      account maakt. Na 12 maanden telt die code niet meer en ruimen we hem op. Het adres zelf bewaren we niet.
    </Text>
    <Text>
      We mailen je alleen om in te loggen, bij een wijziging van je account, één keer als je account twee jaar niet is
      gebruikt, en voor wat je zelf aanzet.
    </Text>
    <Text>
      Dat laatste is de herinnering voor de Foarsizzing. Zet je die aan op Mijn account, dan mailen we je de dag voor
      een wedstrijd, als je nog niet hebt voorspeld. In elk bericht staat een link om de herinnering zonder inloggen uit
      te zetten. Om te zorgen dat er niets dubbel gaat, bewaren we per wedstrijd dat we je het bericht stuurden. Daar
      staat geen adres bij. Het verdwijnt met je account, en een maand na de wedstrijd.
    </Text>
  </>
)

// What we do with data, in a few sentences. The footer and Over ons link here.
export default function PrivacyPage() {
  return (
    <Page.Main areas={areas}>
      <Page.Cell area="head">
        <Heading level={1}>Privacy</Heading>
        <Text appearance="intro">
          Je bent welkom en we willen zo weinig mogelijk van je weten. De site zet geen cookies, tenzij je inlogt, volgt
          niemand en laadt niets van een ander domein.
        </Text>
      </Page.Cell>
      <Page.Cell area="tellen">
        <Card aria-labelledby="tellen">
          <Heading anchor id="tellen" level={2}>
            Wat we tellen
          </Heading>
          <Text>
            We tellen hoeveel bezoekers de site heeft en welke pagina’s ze bekijken. Dat doen we met GoatCounter, een
            dienst uit Ierland met servers in Finland en Duitsland.
          </Text>
          <Text>
            Je browser vraagt dat alleen aan onze eigen site. Wij geven het door aan GoatCounter: de pagina en de titel
            ervan, waar je vandaan kwam, de breedte van je scherm, je IP-adres en de naam van je browser.
          </Text>
          <Text>
            GoatCounter gebruikt je IP-adres en je browser om te zien dat je vandaag al geweest bent, en onthoudt dat
            hoogstens acht uur, alleen in het geheugen. Het IP-adres en de volledige naam van je browser schrijft
            GoatCounter nergens op. Het bewaart alleen totalen, zoals hoeveel bezoekers Firefox gebruikten. Wij
            schrijven ze ook nergens op.
          </Text>
          <Text>De totalen zijn alleen voor de eigenaar. GoatCounter zet niets op je apparaat. Wij ook niet.</Text>
          <Text>
            Wil je niet geteld worden? Zet in je browser Do Not Track of Global Privacy Control aan. Dan sturen we niets
            door. Op de pagina’s van je account en op het beheer tellen we nooit.
          </Text>
        </Card>
      </Page.Cell>
      <Page.Cell area="account">
        <Card aria-labelledby="account">
          <Heading anchor id="account" level={2}>
            Als je een account maakt
          </Heading>
          <AccountText />
        </Card>
      </Page.Cell>
      <Page.Cell area="bericht">
        <Card aria-labelledby="berichten">
          <Heading anchor id="berichten" level={2}>
            Als je ons een bericht stuurt
          </Heading>
          <Text>
            Stuur je ons een bericht, met het formulier bij <Link href="/contact">Contact</Link> of per mail, dan komt
            het in de mailbox van de redactie. We gebruiken het om te antwoorden en bewaren het tot de zaak is
            afgehandeld, hoogstens een jaar.
          </Text>
          <Text>
            Stuur je ons iets via een pagina, dan mailen we je bericht en het adres van die pagina naar de redactie. Je
            naam en e-mailadres hoef je niet te geven. We bewaren het hoogstens een jaar.
          </Text>
          <Text>
            Een bericht uit een formulier bewaren we ook op de site, hoogstens een jaar, en een AI-assistent (Claude)
            kan helpen het te verwerken.
          </Text>
        </Card>
      </Page.Cell>
      <Page.Section area="side" aria-label="Wat de hosting en je browser bewaren, de Sportcast, andere sites en vragen">
        <Card aria-labelledby="hosting">
          <Heading anchor id="hosting" level={2}>
            Wat de hosting bewaart
          </Heading>
          <Text>
            Onze hosting houdt logbestanden bij, met onder meer je IP-adres en de naam van je browser. Dat doet de host
            voor de beveiliging en om de site draaiende te houden. De redactie kan ze zien in het beheerpaneel van de
            host. We gebruiken ze alleen om te controleren of de site goed werkt, en we bewaren er zelf niets van.
          </Text>
        </Card>
        <Card aria-labelledby="cookies">
          <Heading anchor id="cookies" level={2}>
            Wat je browser bewaart
          </Heading>
          <Text>
            Kies je met de knop bovenaan een licht of donker thema, dan bewaart je browser die keuze, alleen op dit
            apparaat. Wij zien dat niet. Je browser bewaart ook één pagina van de site, zonder gegevens over jou, voor
            als je geen verbinding hebt. Wis de gegevens van de site in je browser om ze weg te halen.
          </Text>
          <Text>
            Een redacteur die inlogt in het beheer krijgt een cookie. Het bevat een nummer voor die sessie, niets over
            jou, en het werkt hooguit 14 dagen, en 9 dagen zonder gebruik. Daarnaast bewaart de browser van die
            redacteur een teken dat zegt: hier is iemand ingelogd. Het hoofdmenu toont dan een koppeling naar het
            beheer. Het teken bevat geen gegevens, gaat nergens heen en verandert alleen dat menu, net als de
            themakeuze. Wie een verslag invult, bewaart ook de invoer van dat formulier op dit apparaat, tot het verslag
            is opgeslagen, hij uitlogt of er dertig dagen voorbij zijn. Die invoer gaat nergens heen.
          </Text>
          <Text>
            Een fan die inlogt, krijgt ook een cookie. Het bevat een nummer voor die sessie, niets over jou. Je browser
            stuurt het alleen naar pagina&apos;s onder /fans. Het werkt tot 90 dagen na je laatste bezoek, en hoogstens
            een jaar na het inloggen. Daarnaast bewaart je browser een teken met je schermnaam, zodat de kop op elke
            pagina je initialen toont. Dat teken gaat nergens heen. Een cookiemelding vragen we niet: dit cookie is
            nodig voor iets waar je zelf om vraagt, en het volgt niemand.
          </Text>
        </Card>
        <Card aria-labelledby="sportcast">
          <Heading anchor id="sportcast" level={2}>
            De Sportcast en YouTube
          </Heading>
          <Text>
            De afleveringen van de Sportcast halen we bij YouTube op, met YouTube API Services. Onze server doet dat. Je
            browser vraagt niets aan YouTube, en we sturen YouTube niets over jou. We bewaren alleen de titel, de link,
            de tijd en de duur van een aflevering.
          </Text>
          <Text>
            Klik je op een aflevering, dan ga je naar YouTube. Daar gelden de{' '}
            <Link href={youtubeTermsHref} icon="external-link">
              voorwaarden van YouTube
            </Link>{' '}
            en het{' '}
            <Link href="https://www.google.com/policies/privacy" icon="external-link">
              privacybeleid van Google
            </Link>
            .
          </Text>
        </Card>
        <Card aria-labelledby="andere-sites" surface="soft">
          <Heading anchor id="andere-sites" level={2}>
            Andere sites
          </Heading>
          <Text>
            Klik je door naar een medium of naar ons forum, dan verlaat je deze site. Voor wat die sites met je gegevens
            doen, gelden hun eigen regels.
          </Text>
        </Card>
        <Card aria-labelledby="vragen" surface="warm">
          <Heading anchor id="vragen" level={2}>
            Vragen en klachten
          </Heading>
          <Text>
            Vragen over je gegevens stel je aan de redactie, via het formulier of op <EmailLink />. Voor een klacht kun
            je terecht bij de{' '}
            <Link href="https://www.autoriteitpersoonsgegevens.nl" icon="external-link">
              Autoriteit Persoonsgegevens
            </Link>
            .
          </Text>
        </Card>
      </Page.Section>
    </Page.Main>
  )
}
