# De site telt met GoatCounter, via een eigen baken

- **Datum:** 22 december 2026
- **Besluit:** de site telt bezoekers en paginaweergaven met GoatCounter (#2371).
  De browser neemt alleen contact op met onze eigen site: `public/stats.js` stuurt per pagina één bericht naar `/stats`, en die route geeft het door aan GoatCounter, met het IP-adres en de browsertekst.
  De cijfers zijn alleen voor de eigenaar.
- **Waarom:** de eigenaar wil unieke bezoekers, het verloop en welke pagina's en onderdelen worden gebruikt, voor hoogstens 5 tot 10 euro per maand, met een privacybelofte die klopt.
  GoatCounter is gratis voor niet-commercieel gebruik, bewaart alleen totalen, schrijft het IP-adres en de volledige browsertekst nergens op en zet niets in de browser.
  Onze eigen route filtert en begrenst wat doorgaat.
- **Hoe:**
  - De route stuurt door zonder te wachten, zonder nieuwe poging, zonder wachtrij en zonder database.
  - Grenzen in het geheugen: 60 weergaven per minuut per adres, 600 per minuut in totaal en 10 aanroepen tegelijk.
    De documentatie van GoatCounter noemt 4 verzoeken per seconde, en voor tellen een hogere grens zonder getal.
    Wat GoatCounter weigert, gaat verloren en staat hoogstens één keer per minuut in het logboek.
  - De foutpagina en "niet gevonden" dragen het kenmerk `data-uncounted`, omdat het script niet in elke browser de status van het verzoek kan lezen.
    Bij een fout die niets opvangt, bouwt de browser de pagina zelf en draait het script niet.
  - Van een zoekpagina (een pad dat op `/zoeken` eindigt) gaat geen titel mee, want daarin staat wat iemand zocht.
  - `GOATCOUNTER_URL` en `GOATCOUNTER_TOKEN` staan er allebei of allebei niet.
    Zonder de twee laadt geen pagina het script.
- **Alternatieven:** het script van GoatCounter zelf laden (breekt de CSP en de belofte dat de browser niets van een ander domein vraagt); GoatCounter vanuit de proxy voeden (de proxy ziet elke bot als een bezoeker); Plausible Cloud met een doorgegeven script (9 tot 19 dollar per maand); zelf een dienst draaien (past niet op de host); niets tellen.
- **Later:** op 22 december 2026 (#2389) gaat de taal van de browser niet meer mee: de route leest `Accept-Language` niet.
  Talen staan uit in de instellingen van GoatCounter, dus de taal voegde niets toe.
  De privacytekst noemt nu ook de titel van de pagina, en daarmee alles wat we doorgeven.
- **Later:** vanaf de lancering telt alleen productie: zie _GoatCounter telt alleen productie, op het adres dat acceptatie gebruikte_ (24 december 2026).
