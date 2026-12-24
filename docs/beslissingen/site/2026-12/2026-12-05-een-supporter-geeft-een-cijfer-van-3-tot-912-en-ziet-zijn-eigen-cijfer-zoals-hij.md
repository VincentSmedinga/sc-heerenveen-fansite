# Een supporter geeft een cijfer van 3 tot 9½, en ziet zijn eigen cijfer zoals hij het koos

- **Datum:** 5 december 2026
- **Besluit:** in de Uitblinker geeft een supporter elke speler en de trainer een heel cijfer van 3 tot 9, met of zonder +½ (#1956).
  - Het formulier stuurt twee velden per speler: `cijfer-<verschijning>` met het hele cijfer en `half-<verschijning>` met de waarde `1`.
    Voor de trainer zijn dat `cijfer-trainer` en `half-trainer`.
    Elke andere waarde telt als een gat.
  - Alleen +½ zonder heel cijfer is een gat.
    De fout bij de groep is "Kies ook een heel cijfer voor `<naam>`.", met daarachter "Alleen +½ is geen cijfer."
    De link in de ErrorSummary zegt alleen de eerste zin.
    De teller telt alleen een heel cijfer.
  - Het eigen cijfer staat er zoals de supporter het koos, "7½", in de kolom Jij na het opslaan en op "Alles wat we van je bewaren".
    Gemiddelden houden één decimaal ("7,6").
  - De oude gemiddelden krijgen geen uitleg over de schaal.
- **Waarom:** de supporter herkent het cijfer van de knop.
  Twee velden werken zonder JavaScript, met keuzerondjes en een selectievakje.
  De gemiddelden uit het archief van de Fansite (1 tot 10) en de nieuwe (3 tot 9½) liggen bijna helemaal op elkaar, dus een regel zou een verschil uitleggen dat niemand ziet.
- **Alternatieven:** "7,5" in de decimale notatie van de site; één veld met "7,5", dat alleen met JavaScript te vullen is; een regel onder de tabellen met de oude gemiddelden.
- **Later:** de onderdelen van Fans heten nu Foarsizzing (was Prognose), Útblinker (was Uitblinker), Fankwis (was Fantest) en Fan ’e tribune (was Van de tribune); zie _De onderdelen van Fans hebben Friese namen: Foarsizzing, Útblinker, Fjouwer, Fankwis en Fan ’e tribune_ en _De adressen van de onderdelen van Fans volgen hun Friese namen_.
