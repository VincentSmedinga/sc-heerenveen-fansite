# We zetten strict mode aan zonder de waarden vooraf te controleren

- **Datum:** 24 december 2026
- **Besluit:** we zetten strict mode meteen aan, zonder extra controles op lengte of bereik in de import.
- **Waarom:** een zichtbare fout is beter dan stil verminkte gegevens, en de gaten vragen ongewone invoer.
- **Nadeel:** een paar waarden van buiten, zoals een clubnaam of een groepskop van Wikipedia, geven nu een fout in dat onderdeel van de import.
- **Alternatieven:** eerst elke waarde van buiten controleren, wat meer werk is vlak voor de lancering.
