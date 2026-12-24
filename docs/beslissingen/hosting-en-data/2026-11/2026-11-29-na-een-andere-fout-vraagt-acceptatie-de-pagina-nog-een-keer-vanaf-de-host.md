# Na een andere fout vraagt acceptatie de pagina nog één keer vanaf de host

- **Datum:** 29 november 2026
- **Besluit:** na een fout zonder wachtpagina vraagt de controle van `/bronnen` de pagina nog één keer vanaf de host op, alleen om te tonen wat die antwoordt.
  De run blijft rood.
  De controles van ds.heerenveen.org doen dat niet.
- **Waarom:** bij acceptatie zegt dat antwoord of de nieuwe versie op de host werkt, bijvoorbeeld na een mislukte migratie.
  Zo was het al, en een andere fout verandert niet.
- **Alternatieven:** de aanvraag weghalen (minder uitleg bij een rode run); hem ook aan de controles van ds.heerenveen.org geven (niet gevraagd).
