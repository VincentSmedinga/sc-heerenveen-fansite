# De site mailt via SMTP van de hosting, vanaf de brievenbus van de redactie

- **Datum:** 23 oktober 2026
- **Besluit:** `sendMail` in `apps/site/src/mail.ts` verstuurt platte tekst via SMTP van de hosting, vanaf `fansite@heerenveen.org`, en niet via een dienst van een derde.
  Het contactformulier (#99) en de inloglink van het beheer (#30) gebruiken dezelfde functie.
- **Waarom:** de mail bevat berichten van bezoekers en inloglinks.
  Een mailbezorger zou die lezen en bewaren, en we sturen geen gegevens naar een derde.
- **Let op:** dit is de brievenbus die de redactie ook leest, dus het wachtwoord ervan staat nu ook op de host, in de app.
  Kan mijn.host een apart SMTP-wachtwoord of een tweede brievenbus maken, dan is dat veiliger.
  Dat verandert de code niet.
- **Alternatieven:** een mailbezorger zoals Postmark of Mailgun, die betrouwbaarder bezorgt maar een derde partij is en geld kost.
  Of `sendmail` op de server: geen dependency, maar afhankelijk van hoe de hosting het instelt, en zonder foutmeldingen.
- **Later:** zie _De importer mailt de projecteigenaar als dezelfde import drie runs achter elkaar faalt_.
  `sendMail` staat nu in `packages/shared/src/mail.ts`, en de site importeert hem nog uit `apps/site/src/mail.ts`; de rest blijft zoals het was.
- **Later:** zie _Elke mail krijgt een rustig kader in HTML, met platte tekst ernaast_: "platte tekst" is vervangen.
