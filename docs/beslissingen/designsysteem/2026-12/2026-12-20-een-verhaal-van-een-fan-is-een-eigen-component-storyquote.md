# Een verhaal van een fan is een eigen component, `StoryQuote`

- **Datum:** 20 december 2026
- **Besluit:** `StoryQuote` is een `blockquote` met de tekst van het verhaal en een `footer` met de herkomst.
  De tekst is tekst: de component zet geen markup en geen link uit de tekst om.
- **Waarom:** `ForumQuote` eist een adres van een bericht en zet de tekst tussen aanhalingstekens.
  Een verhaal van een fan is geen citaat van elders.
- **Alternatieven:** `ForumQuote` met een optionele bron (dan kan een citaat zonder bron op de site, tegen principe 4).
- **Later:** sinds 20 december 2026 mag `source` ontbreken, en dan is er geen `footer`: in Beheer staan schermnaam, wedstrijd en datum boven het verhaal (#2231).
