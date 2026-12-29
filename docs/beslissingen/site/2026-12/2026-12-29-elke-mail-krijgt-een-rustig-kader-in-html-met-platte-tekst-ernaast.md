# Elke mail krijgt een rustig kader in HTML, met platte tekst ernaast

- **Datum:** 29 december 2026
- **Besluit:** een mail krijgt HTML in de huisstijl en platte tekst die hetzelfde zegt, uit één gedeelde functie (`frameMail` in `packages/shared/src/mail-frame.ts`).
  - Eén kolom van hoogstens 560 pixels op de paginakleur, zonder kaart, kopbalk of gekleurde vlakken.
  - De letter is de systeemletter.
  - De kleuren staan als vaste waarden in de mail, ook die voor donker.
    Een test houdt ze gelijk aan de design tokens.
  - Het schild gaat als bijlage (`cid:`) in de mail mee.
  - De mail over een verschil met Wikipedia gebruikt het kader als eerste (#2851), de andere mails volgen (#2853).
- **Waarom:** herkenbaar van ons en snel te lezen.
  Kolommen staan in platte tekst niet betrouwbaar onder elkaar.
  Met de bijlage vraagt de mail niets aan een server.
- **Alternatieven:** alleen platte tekst (geen huisstijl, geen tabel); een kader met een rode balk of een blauwe band (te druk); alleen de naam, zonder schild.
  Deze beslissing vervangt "platte tekst" in _De site mailt via SMTP van de hosting, vanaf de brievenbus van de redactie_.
