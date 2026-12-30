# Het schild van de site, als PNG van ons eigen domein, is de afbeelding bij het delen van links

- **Datum:** 23 oktober 2026
- **Besluit:** het schild van de site, als PNG van ons eigen domein, is de afbeelding bij het delen van links.
- **Waarom:** een gedeelde link toont dan meer dan tekst, zonder foto van een ander of een verzoek naar een derde.
  Veel diensten voor het tonen van links accepteren geen SVG, dus het wordt een PNG.
- **Alternatieven:** geen afbeelding (alleen tekst bij het delen); de SVG zelf (wordt vaak niet getoond).
- **Hoe:** `pnpm --filter site share-image` maakt `apps/site/public/share-image.png` (1200 bij 630 pixels) met het Chromium van Playwright: het schild uit `packages/design-system/src/assets/logo.svg`, in het midden op het donkerblauw van de header.
  We maken de PNG één keer en zetten hem in de repository; het script is er alleen voor als het logo verandert.
  Het officiële clublogo staat er niet op.
  `assemble` kopieert `public` mee naar de map voor de host, want Next.js laat die weg uit de standalone build.
  De Content Security Policy staat de afbeelding toe: `img-src 'self'`.
- **Later:** zie _De server tekent een deelafbeelding met `next/og` als ze wordt opgevraagd_: een spelerspagina heeft een eigen afbeelding; het schild blijft voor de andere pagina's en als het tekenen mislukt.
- **Later:** zie _De deelafbeelding van een wedstrijd toont de doelpuntenmakers en het scoreverloop_: ook een wedstrijdpagina heeft nu een eigen afbeelding.
