# De pagina 'Onze bronnen' toont per bron een beschrijving, niet wat we tonen

- **Datum:** 22 oktober 2026
- **Later:** de beschrijving is nu één korte zin, zie _De pagina 'Onze bronnen' is compact, ook met tientallen bronnen_ (18 november 2026).
- **Besluit:** de pagina zegt in één zin dat dit de bronnen zijn waar we het nieuws vandaan halen.
  Per bron staan er de naam als link naar de website en een beschrijving van een of twee zinnen, per soort onder een kop.
  Wat we van een bron tonen, en de toestemming, staan er niet.
- **Hoe:** de beschrijving staat in het register, in de kolom `description` van `sources` (hoogstens 300 tekens).
  We schrijven haar zelf, in eigen woorden.
  Later: de beschrijving van een podcast is de tekst van de maker uit zijn feed (zie _De beschrijving van een podcast is die van de maker_).
  `listEnabledSources` in `@fansite/db/queries` haalt alleen de naam, het domein, de soort en de beschrijving op, dus het beleid en de toestemming komen niet bij een pagina.
- **Waarom:** bezoekers hoeven niet te lezen wat we wel of niet van een bron tonen; dat zien ze zelf.
  Een korte beschrijving zegt wat de bron is, en dat helpt bij het kiezen.
  De toestemming beschrijft ons contact met de bron, en dat is niet aan de pagina.
- **Alternatieven:** per bron in gewone taal zeggen wat we tonen, zoals "kop, link en bronnaam", met één plek die het beleid in die tekst omzet.
  Zo stond het eerst in #70.
  Of ook de toestemmingsstatus tonen; dat laat zien wie we hebben gevraagd en wie nog niet heeft geantwoord.
  Of de beschrijvingen in de code van de site zetten; dan staat een bron op twee plekken, en kan het beheer (#30) ze niet aanpassen.
