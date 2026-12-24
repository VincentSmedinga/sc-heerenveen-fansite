# Een tabel om in te vullen wordt een blok per rij waar hij niet past, naar de breedte van de tabel zelf

- **Datum:** 2 november 2026
- **Besluit:** `InputTable` is een tabel zolang hij 48 rem breed is, en daaronder is elke rij een blok met alle labels in beeld.
  De breedte is die van de tabel zelf (een `@container`-regel), niet die van het venster.
  `DataTable` heeft een tweede uiterlijk, `appearance="text"`, voor kolommen met tekst die links beginnen, een rijkop met een tweede regel en cellen met vrije inhoud; het is geen tweede tabel.
- **Waarom:** een tabel met acht kolommen van invoervelden past op een telefoon niet, en zijwaarts schuiven maakt velden onbereikbaar.
  Het venster zegt niet hoeveel ruimte de tabel heeft: op een middelbaar scherm van 52 tot 76 rem is de hoofdkolom van een brede pagina smaller dan 48 rem, en dan zou een regel voor het venster een tabel tonen die niet past.
  Een container query volgt de ruimte die er is, op elke pagina.
  Elk veld heeft een volledig label (kolomnaam en rij: "Minuut, doelpunt 2"), dus een schermlezer mist niets als een browser de tabel op de telefoon niet als tabel voorleest.
- **Nadeel:** de grens van 48 rem staat vast en volgt het aantal kolommen niet; een tabel met drie kolommen wordt eerder een blok dan nodig.
- **Alternatieven:** een media query op de breedte van het venster; die klopt niet in een smalle kolom.
  Een lijst met kaarten op elke breedte, zoals nu; dat vult een scherm met een paar doelpunten.
  Rollen (`role`) op de tabel en zijn rijen zetten om de tabelbetekenis op de telefoon te houden; elk veld is al volledig benoemd, dus ze voegen niets toe en moeten we bijhouden.
- **Later:** zie _Een rij van een tabel om in te vullen heeft twee regels, een nummer en een prullenbak_.
  De tabel is nu een blok per rij met twee regels, vanaf 40 rem naast het nummer en de knop, en zonder kolomkoppen.
  Wat blijft: de breedte is die van de tabel zelf, en elk veld heeft een volledig label.
- **Later:** zie _Een regel over de ruimte van het component is een container query, een regel over het scherm een media query_ (19 november 2026): dit besluit is er een voorbeeld van.
