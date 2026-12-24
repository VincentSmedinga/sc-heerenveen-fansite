# Een afwijkende formatie is een lijst om te lezen, op een eigen pagina van Kwaliteit

- **Datum:** 13 november 2026
- **Besluit:** de pagina `/beheer/kwaliteit/formaties` (#1191) toont per seizoen de wedstrijden waarvan de formatie van ons niet 4-3-3 en niet 4-2-3-1 is, het nieuwste seizoen bovenaan, met de formatie, de bron van het verslag en een link naar het verslag.
  De link naar de pagina staat boven de tabel van de wedstrijden.
  De twee gewone formaties staan in `usualFormations` (`src/beheer/formations.ts`), zodat een nieuwe gewone formatie één regel is.
  Alleen de formatie van ons telt, en een verslag zonder formatie staat er niet in: dat is een gat dat de tabel al toont.
- **Waarom:** een andere formatie is geen gat maar iets om na te kijken, vaak een fout: een formatie die uit de lijnen van de oude fansite is afgeleid, of een tikfout.
  Dat past bij de lijsten om te lezen, zoals die van de namen, en houdt de tabel met gaten kort.
- **Alternatieven:** een kolom in de tabel (een formatie is geen gat, en de kolom is bijna overal leeg); een instelling in het beheer voor de gewone formaties (niemand vraagt erom).
- **Later:** de pagina staat sinds 16 november 2026 op `/beheer/wedstrijden/kwaliteit/formaties`, onder Wedstrijden (#1304, zie _De kwaliteit van wedstrijden staat onder Wedstrijden, en elk onderwerp krijgt zijn eigen kwaliteitslijst_).
- **Later:** sinds 23 december 2026 staat de link onder de inleiding, zonder uitleg erachter; zie _De links van de kwaliteitspagina's staan bij elkaar onder de titel_.
