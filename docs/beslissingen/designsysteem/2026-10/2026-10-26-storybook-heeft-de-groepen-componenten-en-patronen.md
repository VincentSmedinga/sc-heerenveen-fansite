# Storybook heeft de groepen Componenten en Patronen

- **Datum:** 26 oktober 2026
- **Besluit:** de zijbalk heeft de groepen Componenten en Patronen, en een verplaatste story mag een nieuw adres krijgen.
  - **Indeling:** een component is één element of een algemeen onderdeel dat op elke site past.
    Een patroon zet componenten samen voor één soort inhoud van deze site.
    Componenten heeft vijf subgroepen:
    - Pagina: Root, Body, Head, Page en de delen van Page.
    - Tekst: Heading, Text, Link, List, Emphasis, Strong en Time.
    - Formulier: Form, Field, Input, Textarea, Select, Button, SegmentedControl, ErrorSummary en Honeypot.
    - Navigatie: Navigation, Pagination, Filter, RefreshButton en PullIndicator.
    - Weergave: Card, DataTable, DonutChart, Pictogram en Logo.
  - **Patronen:** NewsItem, ArticleCard, Article, DiscussionItem, WikipediaCredit, Match, ShortMatch, StandingsTable en TopScorersTable.
    Navigation, Pagination, Filter, SegmentedControl en ErrorSummary bouwen op andere componenten, maar zijn algemeen en blijven componenten.
    Het lege hoofdstuk Patronen en de pagina Componenten/Overzicht vervallen.
    De volgorde in de zijbalk staat vast in `storySort`, binnen een groep alfabetisch.
    Een pagina van een patroon is zoals die van een component, met één zin erbij waaruit het is gebouwd.
  - **Nieuwe adressen:** een verplaatste story mag een nieuwe URL en een nieuw id in de MCP-server krijgen.
    Huisstijl, Redactie, Tokens en HTML-elementen houden hun id, omdat het sjabloon van de pull request en `CONTRIBUTING.md` ernaar linken.
- **Waarom:** de indeling laat iemand die de zijbalk opent zien wat algemeen is en wat bij deze site hoort, zoals het Amsterdam Design System dat met zijn subgroepen doet.
  Dat kan zonder pagina's vol tekst.
- **Gevolg:** de stories verhuizen met #350.
- **Alternatieven:** de groep Composities of Pagina's noemen in plaats van Patronen.
  Subgroepen op soort component in plaats van op functie.
- **Later:** sinds Storybook 11 (7 december 2026) staat de volgorde in `storySorts` in `.storybook/main.ts`.
  Storybook 11 leest `storySort` in `.storybook/preview.tsx` niet meer.
- **Later:** zie _`WikipediaCredit` heet `SourcesDisclosure`_ (17 december 2026): `WikipediaCredit` heet nu `SourcesDisclosure`; de props en het gedrag zijn gelijk.
