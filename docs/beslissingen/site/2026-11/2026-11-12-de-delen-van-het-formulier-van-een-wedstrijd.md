# De delen van het formulier van een wedstrijd

- **Datum:** 12 november 2026
- **Besluit:** `/beheer/wedstrijden/<id>/<deel>` heeft de delen `uitslag` (Aftrap, Uitslag en Verlenging), `gegevens`, `doelpunten` en `wijzigingen` (#1162).
  - **De navigatie** "Delen van de wedstrijd" is een `Filter` uit het designsysteem: Alles, Uitslag, Gegevens, Doelpunten, Verslag, en Wijzigingen als er iets wacht.
    Verslag gaat naar de pagina van het verslag, die er al was; de oude link "Naar het verslag" boven het formulier is daarmee weg.
  - **Opslaan van een deel** neemt alleen de velden van dat deel uit het formulier, en elk ander veld zoals de database het nu heeft (`mergePart`).
    Zo maakt een deel nooit ongedaan wat iemand intussen in een ander deel opsloeg.
    Het logboek schrijft dezelfde regel `match.edit` als het hele formulier.
  - **Een fout in een ander deel**, zoals doelpunten die niet meer bij een nieuwe uitslag passen, staat in de foutsamenvatting als "In een ander deel van de wedstrijd: …" en linkt naar "Hele wedstrijd bewerken".
  - **Binnengekomen namen:** het deel Doelpunten zegt in één zin boven de tabel met welke naam een doelpunt van ons zonder speler binnenkwam: Zonder speler binnengekomen: doelpunt 1 als "Hansen".
  - **Terug:** een adres met `terug` binnen `/beheer` bepaalt waar Annuleren en de link bovenaan heen gaan; een ander adres wordt genegeerd.
  - **Een speler toevoegen** vanaf het deel Doelpunten komt na het opslaan of Annuleren terug op dat deel: het adres van het formulier van een speler krijgt `deel=doelpunten`.
  - **Eén pagina:** het hele formulier en de delen zijn één pagina, `[id]/[[...deel]]/page.tsx`, zodat de controles op de rol en de compacte dichtheid één bestand lezen.
- **Waarom:** `Filter` is al de rij links met `aria-current` in het beheer, en breekt af op een telefoon.
  `SegmentedLinks` breekt zes woorden midden in een woord af.
  Eén zin boven de tabel past in de tabel van velden, die geen hint per veld heeft.
- **Alternatieven:** de waarden van de andere delen als verborgen velden meesturen (overschrijft wat iemand intussen opsloeg).
  Een nieuw onderdeel voor tabbladen in het designsysteem.
  De binnengekomen naam bij elk doelpunt in de tabel (vraagt een hint per veld in `InputTable`).
- **Later:** zie _De reden bij een opslag of een besluit in het beheer is optioneel_ (12 november 2026): de reden bij Opslaan mag leeg.
