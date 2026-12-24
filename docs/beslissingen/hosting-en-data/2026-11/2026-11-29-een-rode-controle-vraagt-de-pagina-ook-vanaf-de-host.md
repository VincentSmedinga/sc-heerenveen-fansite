# Een rode controle vraagt de pagina ook vanaf de host

- **Datum:** 29 november 2026
- **Besluit:** na een fout vraagt de run `/bronnen` ook vanaf de host op en toont hij het IP-adres van de runner.
  De run blijft rood.
- **Waarom:** zo zien we of de nieuwe versie op de host werkt.
  mijn.host kan met het adres en de tijd in zijn eigen logs zoeken.
  Het is het adres van een runner van GitHub, niet van een bezoeker.
- **Alternatieven:** alleen de aanvraag vanaf de host, zonder adres; alleen loggen wat de runner kreeg.
- **Later:** zie _Bij de wachtpagina controleert de deploy vanaf de host_ (29 november 2026) en _Alleen de wachtpagina leidt naar de host_ (29 november 2026): bij de wachtpagina beslist het antwoord vanaf de host.
  Na elke andere fout geldt deze beslissing nog: de run blijft rood.
