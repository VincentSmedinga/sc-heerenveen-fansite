# De overgang van de schakelaar heeft een naam per plek

- **Datum:** 2 november 2026
- **Besluit:** de naam van de overgang tussen pagina's hoort bij de plek van de schakelaar, niet bij het onderdeel (#657).
  `SegmentedLinks` krijgt een optionele eigenschap `place`, een woord dat de pagina kiest, zoals `stand` op Wedstrijden of `statistieken` op Statistieken.
  Het component zet daarvan `hf-segmented-thumb-<plek>` voor de knop en `hf-segmented-option-<plek>-<nummer>` voor elke keuze, als custom properties (`--hf-segmented-thumb-name` en `--hf-segmented-option-name`), en `segmented-control.css` leest die in `view-transition-name`.
  Een schakelaar zonder plek heeft geen naam en doet niet mee.
  De site geeft elke schakelaar een eigen plek: `stand` (Wedstrijden), `statistieken`, `spelers`, `tegenstanders`, `tegenstander` (de pagina van een club) en `berichten` (`/beheer/berichten`).
  Dezelfde plek heeft dezelfde naam op elke versie van de pagina, dus een andere keuze, een ander seizoen of een andere competitie laat de knop schuiven.
  Een naam die maar één van de twee pagina's heeft, is niet gekoppeld: `::view-transition-old(*):only-child` verdwijnt meteen en `::view-transition-new(*):only-child` krijgt geen fade, zodat er geen schim van de oude knop of letters blijft.
- **Waarom:** de browser koppelt elementen met dezelfde naam op de oude en de nieuwe pagina.
  Met dezelfde namen op elke schakelaar vloog de knop van "Welke stand" onderaan Wedstrijden naar "Welke wedstrijden" bovenaan Statistieken, met de letters mee.
  Alleen de pagina weet of twee schakelaars dezelfde zijn.
  Het blijft CSS en een `style`, dus nog steeds een servercomponent zonder script, en de HTML verschilt alleen in de `style`.
- **Gevolg:** de HTML van een schakelaar met een plek heeft een custom property meer op de groep en een `style` op elke link.
  De tests van de pagina's en de rooktest lezen die opmaak.
  `segmented-control-css.test.ts` eist dat de namen uit die custom properties komen, en `e2e/segmented-places.spec.ts` dat de namen van de vier pagina's verschillen en bij een andere keuze gelijk blijven.
  Een pagina met twee schakelaars kan nu twee plekken geven; dezelfde plek twee keer op één pagina blijft fout, want een naam kan maar één element hebben.
  Hoogstens vier keuzes per schakelaar hoeft niet meer: een keuze krijgt een naam uit haar nummer, zonder grens.
- **Alternatieven:** de overgang laten beginnen op de nieuwe pagina, met de knop op de oude keuze (de nieuwe pagina kent de oude keuze alleen met een script in `pageswap` en `pagereveal`, dat we in #500 uitsloten, en het laat ook bij een wissel tussen verschillende schakelaars iets schuiven).
  `view-transition-name` alleen op de knop en niet op de letters (de letters liggen dan onder de knop).
  De overgang met een script uitzetten voor schakelaars op een andere plek (meer code, werkt niet zonder script).
- **Later:** zie _De schakelaar gebruikt geen overgang tussen pagina's_ (11 november 2026): de eigenschap `place` en de namen zijn weg.
