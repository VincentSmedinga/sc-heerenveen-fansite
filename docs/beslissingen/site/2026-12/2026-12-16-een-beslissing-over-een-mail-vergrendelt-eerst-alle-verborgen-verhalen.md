# Een beslissing over een mail vergrendelt eerst alle verborgen verhalen

- **Datum:** 16 december 2026
- **Besluit:** een actie op de pagina van een mail vergrendelt alle rijen van `hidden_stories`, en de plek voor een nieuwe, voordat hij de berichten vergrendelt (#2157).
- **Waarom:** dat is de volgorde van "Verberg", dus de twee wachten op elkaar in plaats van allebei vast te lopen.
  De actie hoeft vooraf niet te weten bij welk verhaal een bericht hoort, ook niet als de import dat intussen verandert.
- **Nadeel:** zolang de actie duurt, wachten "Verberg" en "Toon weer" op elk verhaal, ook op een verhaal dat niet in de mail staat.
  De actie wacht ook op een import die een verborgen verhaal vasthoudt.
  De tabel is klein en een actie is kort.
- **Alternatieven:** alleen de verhalen van de mail vergrendelen (dan moeten hun sleutels vóór de transactie gelezen worden, en begint de actie opnieuw als de import er een verandert); niets vergrendelen ("Verberg" en "Herstellen" op hetzelfde moment laten dan een bericht zichtbaar).
