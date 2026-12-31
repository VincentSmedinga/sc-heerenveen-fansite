# Het adres van het dagrapport staat in `REPORT_MAIL_TO`

- **Datum:** 31 december 2026
- **Besluit:** het rapport gaat naar `REPORT_MAIL_TO` en naar niemand anders (#3029).
  De bezoekers komen uit GoatCounter met een eigen sleutel die alleen leest, `GOATCOUNTER_READ_TOKEN`.
- **Waarom:** het rapport is voor de eigenaar, en op acceptatie blijft het zo uit.
  De privacypagina zegt dat de totalen van GoatCounter alleen voor de eigenaar zijn.
  De sleutel van de site mag alleen weergaven registreren en blijft zo.
- **Alternatieven:** `ALERT_MAIL_TO` hergebruiken.
  De sleutel van de site ook laten lezen.
