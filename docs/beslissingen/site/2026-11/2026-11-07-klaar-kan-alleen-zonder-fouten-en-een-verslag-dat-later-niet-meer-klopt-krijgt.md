# "Klaar" kan alleen zonder fouten, en een verslag dat later niet meer klopt, krijgt "Controleer"

- **Datum:** 7 november 2026
- **Besluit:** opslaan met status `bezig` kan altijd, als de gegevens zelf te bewaren zijn (#829).
  Opslaan met `klaar` doet alleen als de regels van #828 geen fout geven, en laat anders het verslag op `bezig` staan, met de fouten bij de velden en een melding bovenaan.
  Verandert de uitslag van Wikipedia daarna zo dat de doelpunten niet meer kloppen, dan blijft de status staan en toont de lijst Controleer en het scherm de fout, tot het is hersteld.
  - **Wat de gegevens zelf te bewaren maakt:** de database wil een minuut van 1 tot 120, blessuretijd van 1 tot 15 na minuut 45, 90, 105 of 120, een rugnummer van 1 tot 99 dat één keer in een team voorkomt, en een speler die één keer eruit en één keer erin gaat en elke soort kaart één keer krijgt.
    Een verslag dat daar niet aan voldoet, wordt niet bewaard, ook niet als `bezig`: de fout staat bij het veld en niets wordt opgeslagen.
    Voor het overige (een elftal van tien, een tweede aanvoerder, een assist van een speler die niet op het veld stond) bewaart het scherm het verslag als `bezig` en noemt de fouten.
  - **Controleer** wordt bij het lezen van de lijst en van het scherm uitgerekend uit de regels, en niet opgeslagen: de status in `match_reports` blijft `klaar`.
  - **Een opslag zonder verschil schrijft niets**, ook geen regel in het logboek en geen nieuwe tijd van `saved_at`.
    Het scherm vergelijkt het verslag met wat er staat (spelers, gebeurtenissen en doelpunten, met de plek van elke gebeurtenis).
  - **Waarschuwingen** (te veel wissels, een korte bank) staan bij hun lijst en houden niets tegen.
- **Waarom:** iemand moet een verslag kunnen onderbreken, en toch weet de lezer van de pagina (#831) alleen van een verslag dat klopt.
- **Alternatieven:** "klaar" ook met fouten laten opslaan en alleen waarschuwen (dan telt een verslag dat niet klopt mee in de cijfers); Controleer opslaan als status (een derde waarde die de import of een pagina moet bijhouden terwijl de regels het altijd kunnen uitrekenen).
- **Later:** zie _De kolom Verslag heeft gewone woorden_ (8 november 2026): de lijst zegt nu "Klopt niet" in plaats van Controleer.
