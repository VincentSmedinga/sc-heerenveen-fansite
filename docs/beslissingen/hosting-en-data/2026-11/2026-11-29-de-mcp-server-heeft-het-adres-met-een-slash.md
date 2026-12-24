# De MCP-server heeft het adres met een slash

- **Datum:** 29 november 2026
- **Besluit:** het openbare adres is `https://ds.heerenveen.org/mcp/`.
  De controle volgt geen doorverwijzing.
- **Waarom:** de host stuurt een `POST` zonder slash vaak door, en daarna weigert de app het verzoek.
  Met slash werkt het, en de oplossing zit helemaal in de repository.
- **Gevolg:** wie de server toevoegde zonder slash, voegt hem opnieuw toe (zie [`designsysteem-publiceren.md`](../../../designsysteem-publiceren.md)).
- **Alternatieven:** een regel in `.htaccess` op de host (het oude adres blijft, maar het is niet getoetst of de host die regel volgt, en alleen de eigenaar kan hem zetten); beide; de controle de `POST` laten herhalen (de run wordt groen, maar agents houden de fout).
