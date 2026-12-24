# Een rij met tekst in `DataTable` kan haar link een verborgen begin geven

- **Datum:** 5 december 2026
- **Besluit:** een rij van een tabel met tekst heeft de optie `linkPrefix`: verborgen tekst vóór de kop in de link, voor een schermlezer (#1861).
  Clubtopscorer per seizoen geeft "Doelpunten van" mee: een schermlezer hoort "Doelpunten van 2024/25", en op het scherm staat "2024/25".
  De tekst staat in een `span` met `hf-visually-hidden`, met de spatie erin, zoals in `Winner` en `NewsItem`.
- **Waarom:** een link die alleen "2024/25" heet, zegt niet waar hij heen gaat.
  De naam van de link bevat de tekst die je ziet, dus wie met spraak bedient, kan "2024/25" zeggen.
- **Alternatieven:** `aria-label` op de link (vertaalhulpen slaan die over, en het project gebruikt verborgen tekst); de zichtbare kop "Doelpunten 2024/25" (de kolom wordt breder op een telefoon).
