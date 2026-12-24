# In Firefox hebben grafieken op papier dezelfde getallen en namen als in Chrome

- **Datum:** 14 december 2026
- **Besluit:** `BarChart` (en dus `FormChart`), `DonutChart` en `MatchScoreBar` hebben in Firefox op papier dezelfde getallen en namen als in Chrome op A4 staand (#2121).
  De regels staan in `hf.print`, achter `@supports (-moz-appearance: none)`, dus alleen Firefox leest ze.
  - Alle getallen, waarden en minuten staan vanaf het begin in de indeling.
    Een containerquery verbergt daarna met `visibility` wat niet past, op de echte breedte.
  - Wat de indeling verandert, volgt niet de echte breedte maar een kaart van 32rem of breder, zoals een kaart op A4 staand.
    Dat zijn de kolom met getallen aan de zijkant, de lange tekst onder de as en de rijen met namen boven de grafiek.
  - In een grafiek smaller dan 32rem staan de namen boven de grafiek er niet, want ze zouden over elkaar staan.
  - De ruimte om een staaf en de getallen boven twee staven volgen die brede kaart niet.
    Om één staaf houdt Firefox op elke breedte 1 pixel, zoals in een smalle grafiek.
    Met 2 pixels worden de staven van een smalle grafiek met veel plekken streepjes.
    Twee staven op een plek krijgen wel 2 pixels, zoals in een brede grafiek, want minder dan in een smalle maakt geen staaf dunner.
    De getallen daarboven houden de maat van een smalle grafiek, 0,65 em in plaats van 0,7 em.
- **Waarom:** zonder getallen zegt een grafiek niet wat hij telt, en niet elke grafiek heeft er een tabel bij.
  Firefox 162 past een containerquery op papier wel toe, op de echte breedte, maar deelt de pagina daarna niet opnieuw in.
  Een andere kleur of verbergen met `visibility` is te zien, maar wat een query laat verschijnen, ontbreekt.
- **Nadeel:** dit hangt aan hoe Firefox nu afdrukt.
  Playwright drukt niet af in Firefox, dus alleen een controle met de hand ziet of het blijft werken.
  Een staafgrafiek die smaller is dan 32rem krijgt in Firefox toch de kolom aan de zijkant en de lange tekst van een brede.
  Op de pagina's die we bekeken, is op A4 staand elke staafgrafiek breder.
  Op Letter of liggend kan Firefox het anders tonen dan Chrome, en daarvoor beloven we niets.
- **Alternatieven:** een terugval die van elke containerquery verliest, met `:where()` zoals bij het veld (wat standaard verborgen is, moet dan ook in Chrome en Safari zichtbaar worden); herkennen of queries werken met een query die altijd waar is (Firefox past die ook toe); de breedte van A4 aannemen voor alle getallen (dan staan op een smalle ring waarden die Chrome weglaat); alleen de tabellen (niet elke grafiek heeft er een); alleen de waarden tonen en de getallen langs de assen weglaten.
