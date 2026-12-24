# Een uitgestelde wedstrijd blijft in het programma staan als "Uitgesteld"

- **Datum:** 25 oktober 2026
- **Besluit:** een uitgestelde wedstrijd blijft op zijn plek in het programma, zonder nieuwe datum, en telt niet als gespeeld.
  Zodra Wikipedia een nieuwe datum heeft, nemen we die over.
  De importer herkent een uitgestelde wedstrijd aan een score die "uitgesteld" of "afgelast" zegt.
- **Waarom:** supporters zien dan waarom de wedstrijd niet doorging, en niemand zoekt hem tevergeefs.
  We hebben nog geen uitgestelde wedstrijd op de pagina gezien, dus de herkenning is een aanname.
  Schrijft Wikipedia het anders, dan geeft de import een fout en blijft de laatste goede versie staan.
- **Alternatieven:** de wedstrijd verbergen tot er een nieuwe datum is.
- **Later:** zie _Een wedstrijd onder Inhaalronde telt voor de ronde waaruit hij is uitgesteld, en vervangt het blok zonder uitslag_: de pagina heeft een uitgestelde wedstrijd twee keer, en het blok onder `Inhaalronde <nummer>` met een uitslag vervangt dat zonder uitslag.
  Een uitgestelde wedstrijd zonder uitslag blijft staan zoals hier.
- **Later:** zie _Een wedstrijd die nooit meer wordt gespeeld heeft een eigen status, `cancelled`, en de importer bepaalt dat per seizoen dat voorbij is_ (3 november 2026): in een seizoen dat voorbij is, wordt een wedstrijd die nog uitgesteld is `cancelled` en zegt de site "Geannuleerd".
  In het lopende seizoen blijft het zoals hier.
