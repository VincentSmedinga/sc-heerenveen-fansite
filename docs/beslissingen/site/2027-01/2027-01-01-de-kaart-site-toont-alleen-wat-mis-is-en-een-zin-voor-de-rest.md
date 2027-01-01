# De kaart Site toont alleen wat mis is, en één zin voor de rest

- **Datum:** 1 januari 2027
- **Besluit:** op de startpagina van Beheer ziet de eigenaar naast Te doen de kaart Site (#3064).
  - **Alleen wat niet goed is** krijgt een regel, een tag en het warme vlak.
    De rest staat in één zin.
  - **De kaart, Te doen en Stand** bepalen met dezelfde functie (`siteFaults`) wat mis is.
    Stand geeft wat mis is in de kaart Server ook de tag "Storing" en het warme vlak.
  - **Wat niet te meten is,** heet niet "goed".
- **Waarom:** de eigenaar hoeft Stand niet te openen om te weten of er iets mis is.
- **Alternatieven:** elk onderdeel altijd met zijn waarde tonen, zodat een storing tussen de goede regels staat.
- **Later:** zie _Een mislukte deploy, controle of meting telt als storing_.
  De regels voor de kaart Site blijven gelden, met meer onderdelen.
