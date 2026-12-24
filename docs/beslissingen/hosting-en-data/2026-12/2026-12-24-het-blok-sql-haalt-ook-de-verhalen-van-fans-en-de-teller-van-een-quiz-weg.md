# Het blok SQL haalt ook de verhalen van fans weg en zet de teller van een quiz terug

- **Datum:** 24 december 2026
- **Besluit:** de verhalen van Fan 'e tribune (`supporter_stories`) gaan niet mee naar productie.
  Het blok zet ook bij quizzen met bron `redactie` de deelnemers en het gemiddelde leeg.
  De berichten die de redactie verborg (`hidden_stories`), blijven verborgen.
- **Waarom:** Fans begint op productie leeg.
  De teller van een quiz komt uit de inzendingen, en een quiz met deelnemers is vergrendeld en toont hun aantal.
- **Alternatieven:** de verhalen laten staan; de teller laten staan.
