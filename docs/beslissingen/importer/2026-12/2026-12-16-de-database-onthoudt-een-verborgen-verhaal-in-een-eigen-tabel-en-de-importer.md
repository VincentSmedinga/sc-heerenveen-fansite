# De database onthoudt een verborgen verhaal in een eigen tabel, en de importer verbergt wat erbij komt

- **Datum:** 16 december 2026
- **Besluit:** `hidden_stories` heeft een rij per verborgen verhaal: een bron van het verhaal, de sleutel (`thread_key`), en de tijd, de redacteur en de reden (#2147).
  - **Welk verhaal:** de rij telt voor elke bron van dezelfde uitgever als de bron in de rij, en zonder uitgever alleen voor die bron.
  - **Wie schrijft:** "Verberg" in Berichten zet de rij, "Toon weer" haalt haar weg.
    Een bericht zonder sleutel is zijn eigen verhaal, waar niets bij komt, dus dat krijgt geen rij.
    Een verhaal heeft één rij: nog een keer "Verberg" vervangt haar.
  - **Wat de importer verbergt:** een bericht dat nieuw is, of een andere sleutel krijgt, en zo bij een verborgen verhaal komt.
    Dat geldt ook voor een bericht van voor de regel dat zijn sleutel pas nu krijgt.
    Een bericht dat de sleutel al had en te zien is, laat hij zo.
  - **Tijd:** `hidden_at` van zo'n bericht is de tijd van de redacteur, zodat Berichten zegt wanneer die het verhaal verborg.
    De regel in het logboek heeft de tijd van de import, zonder account.
  - **Tegelijk:** de importer leest de rijen met een slot voordat hij de berichten schrijft, en "Verberg" schrijft de rij voordat het de berichten leest.
    Zo wacht de een op de ander en blijft geen nieuw bericht zichtbaar.
    Heeft de importer het aangeklikte bericht intussen een andere sleutel gegeven, dan begint "Verberg" of "Toon weer" opnieuw.
- **Waarom:** een rij per verhaal is ook er als het verhaal één bericht telt, en "Toon weer" haalt haar in één keer weg.
- **Alternatieven:** een vlag op elk bericht, en de importer zoekt een verborgen bericht met dezelfde sleutel (dan telt ook een bericht van "Niet plaatsen", en een bericht dat per stuk verborgen is, zou latere versies verbergen); alleen bij een nieuw bericht kijken (een link die van code verandert, zet het verhaal dan terug op de site).
- **Later:** de import zet eerst de sloten op alle verhalen van een feed, en schrijft daarna de berichten (16 december 2026, #2160).
  Hij doet dat in één opdracht, zodat hij de rijen in de volgorde van de tabel vergrendelt.
  Dat geldt ook voor een verhaal waar niets bij komt, en voor het verhaal dat een bericht verlaat.
  Daarvóór ging het per portie van 500 berichten.
  Vanaf de tweede portie vroeg de import dan een slot op een verhaal terwijl hij al sloten op berichten had.
  Zo kon een grotere feed met "Verberg" of "Toon weer" in een deadlock komen.
  De andere keuzes waren: opnieuw proberen na een deadlock (die blijft dan ontstaan), een transactie per portie (bij een fout is een feed half bewaard) en niets doen.
  Ook "Toon weer" van een verhaal zonder rij wacht nu op de import: zie _"Toon weer" zet de rij van het verhaal voordat het haar weghaalt_ in `site/` (16 december 2026).
