# Voor SMTP gebruiken we nodemailer 10.0.16

- **Datum:** 24 oktober 2026
- **Besluit:** `apps/site` heeft `nodemailer` 10.0.16 als dependency.
  Licentie MIT-0, past bij de EUPL-1.2 (een vrije licentie zonder voorwaarden).
  Het pakket heeft zelf geen dependencies en geen installatiescript: `prepare` staat in zijn `package.json`, maar pnpm draait dat alleen voor pakketten uit een git-repository, niet voor die uit het register.
  `allowBuilds` blijft dus ongewijzigd.
- **Waarom:** een paar regels zijn niet genoeg.
  SMTP vraagt om STARTTLS, inloggen, de juiste codering van accenten in onderwerp en tekst (`=?UTF-8?…?=`, quoted-printable), een regel die met een punt begint, regels van hoogstens 998 tekens, en antwoordcodes die goed of fout zijn.
  Een eigen client daarvoor moeten we zelf bewaken, en de bezoekers schrijven in het Nederlands, dus accenten komen vaak voor.
  Nodemailer wordt onderhouden, en de bibliotheek doet precies dit en niets meer.
- **Versie:** 10.0.16 van 7 oktober 2026.
  De nieuwste versies zijn van de afgelopen dagen: er komt elke paar dagen een versie uit, en een versie die al een paar weken oud is, heeft de tijd gehad om fouten te laten zien.
- **Alternatieven:** een eigen SMTP-client op `node:tls`.
  Dat is geen dependency, maar de coderingen en de randgevallen zijn dan van ons.
  Of een andere bibliotheek; nodemailer is de gangbare keuze voor Node en heeft zelf geen dependencies.
- **Later:** zie _De importer mailt de projecteigenaar als dezelfde import drie runs achter elkaar faalt_.
  `nodemailer` is een dependency van `@fansite/shared`, waar `sendMail` nu staat, en niet meer van `apps/site`.
