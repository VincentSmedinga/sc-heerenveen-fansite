# De tooltip is voor de aanwijzer en aanraking, de grafiek blijft verborgen voor een schermlezer

- **Datum:** 5 november 2026
- **Besluit:** de grafiek blijft `aria-hidden` en krijgt geen bediening met het toetsenbord en geen plek in de volgorde van Tab (#726).
  De tooltip is een extra voor wie een muis, een pen of een scherm met aanraking heeft; zonder JavaScript is er geen tooltip.
  De pagina geeft dezelfde getallen als tekst (bij `FormChart`: een tabel in een `Disclosure`, met `averagesOf` en `formatAverage` uit het designsysteem, zodat de tabel en de tooltip met dezelfde getallen rekenen).
  - **Muis en pen:** de tooltip springt naar het dichtstbijzijnde punt zolang de aanwijzer boven de grafiek is, en gaat weg als de aanwijzer de grafiek verlaat en bij Escape.
  - **Aanraking:** een tik toont de tooltip, zijwaarts slepen verplaatst hem en een veeg omhoog of omlaag scrolt de pagina nog (`touch-action: pan-y` op de laag van de aanwijzer).
    Neerleggen van de vinger toont nog niets, want het kan het begin van een scroll zijn; de tooltip komt bij het loslaten of bij slepen.
    Hij blijft staan als de vinger loslaat, en gaat weg bij een tik buiten de grafiek of bij Escape.
- **Waarom:** een eigen bediening met pijltjes, een live-regio en een grafiek die niet meer verborgen is, is veel om te bouwen en te testen, en een tabel helpt iedereen, ook wie niet kan wijzen.
  Op een telefoon is er geen hover, en een tooltip die bij het loslaten weggaat, is verdwenen op het moment dat je de vinger wegneemt om te lezen.
- **Alternatieven:** een grafiek met bediening met het toetsenbord (veel meer werk, meer kans op fouten); alleen de tooltip zonder tekst (de waarde per speelronde is dan nergens als tekst te lezen); de tooltip alleen tonen zolang de vinger op het scherm ligt; geen ondersteuning voor aanraking (dan krijgt een telefoon alleen de tabel).
- **Nog niet:** een tooltip bij een knop of pictogram die op hover en focus verschijnt, en een tooltip bij de staafjes; daar komt een eigen issue voor als het nodig is.
- **Later:** zie _De regels voor grafieken staan in een hoofdstuk van de checklist, en een test meet de tonen_ (2 december 2026): wat hier over de grafiek en de tekst staat, is nu een regel van de checklist.
  De cijfers staan als zichtbare tekst.
