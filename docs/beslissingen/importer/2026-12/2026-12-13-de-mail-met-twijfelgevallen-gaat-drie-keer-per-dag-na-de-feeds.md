# De mail met twijfelgevallen gaat drie keer per dag, na de feeds

- **Datum:** 13 december 2026
- **Besluit:** de eerste run na 07.00, 15.00 en 23.00 uur Nederlandse tijd mailt de nieuwe twijfelgevallen (#2091).
  De stap draait na de feeds, in dezelfde run en onder dezelfde lock.
  Elk moment staat als Nederlandse datum en tijd in `doubtful_mails`, dus een tweede run stuurt niets.
  Sloeg cron momenten over, dan komt er één mail.
  Is er niets nieuws of wil niemand de mail, dan is het moment toch klaar.
- **Waarom:** drie vaste momenten zijn voorspelbaar, en na de feeds zit het nieuwste erbij.
  We rekenen met de Nederlandse klok en niet met een verschil met UTC, dus zomer- en wintertijd kloppen vanzelf.
- **Alternatieven:** een mail bij elk twijfelgeval (te veel); een eigen cronjob (nog een bestand en een schema om in te stellen).
- **Later:** zie _Een tijd is overal "20:00", zonder "uur", uit één functie_ in `redactie/` (16 december 2026, #2169): Beheer en de documentatie schrijven deze tijden als "07:00", "15:00" en "23:00".
  De momenten blijven.
