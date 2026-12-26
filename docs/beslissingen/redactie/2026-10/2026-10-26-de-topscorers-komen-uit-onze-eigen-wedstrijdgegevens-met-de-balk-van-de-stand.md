# De topscorers komen uit onze eigen wedstrijdgegevens, met de balk van de stand

- **Datum:** 26 oktober 2026
- **Besluit:** `/wedstrijden` krijgt een kaart met de beste vijf (met gelijkstaanden) doelpuntenmakers van sc Heerenveen dit seizoen, uit `match_goals`, in alle wedstrijden, met dezelfde soort balk als in de stand.
  De kaart staat in de zijbalk direct onder de kaart "Stand", en de zijbalk heet nu "De stand, de ranglijsten en de uitslagen".
- **Waarom:** de gegevens staan al in de database, dus er is geen nieuwe bron en geen nieuw verzoek aan Wikipedia.
  Een balk laat het verschil tussen twee spelers beter zien dan een getal, zoals bij de punten in de stand.
  Alle wedstrijden in één lijst is eenvoudig en komt overeen met wat supporters bedoelen met "topscorer van het seizoen".
- **Hoe:** de pagina telt de doelpunten uit de wedstrijden die ze al heeft (`listSeasonMatches` geeft de doelpuntenmakers mee), dus er komt geen vraag bij.
  Een doelpunt telt voor een speler als `ours` waar is en `own_goal` niet: een penalty telt mee, een eigen doelpunt van een tegenstander niet, en een doelpunt van de tegenstander ook niet, ook niet bij een speler met dezelfde naam.
  Een speler is de naam zoals `match_goals` hem bewaart, dus twee spelers met dezelfde naam tellen samen.
  Gelijke aantallen delen een plaats (1, 2, 2, 4) en staan op alfabet; de kaart toont de eerste vijf en iedereen die met de vijfde gelijk staat, tot acht rijen.
  Onder de tabel staat "Gebaseerd op de doelpuntenmakers van X van Y gespeelde wedstrijden" als een gespeelde wedstrijd met een doelpunt van ons geen doelpuntenmakers heeft; zonder doelpunten staat er een zin in plaats van de tabel.
  De balk is een gedeeld stuk (`Bar` en `bar.css` in het designsysteem), gebruikt door de `StandingsTable` en de nieuwe `TopScorersTable`; de eigenschap heet `--hf-bar-share` en de container query staat op `hf-bar-place`, onder dezelfde 19 rem.
  Dat ook de rij van sc Heerenveen het hele groen houdt, blijft in `standings-table.css`.
  De kop van de doelpunten is de afkorting D, op verzoek van de projecteigenaar op 26 oktober 2026, zoals G en P in de stand: een schermlezer hoort "doelpunten" en onder de tabel staat "D doelpunten", in een gedeelde legenda (`hf-bar-legend`, eerst `hf-standings-legend`).
- **Alternatieven:** de Eredivisie en de beker apart tonen (nauwkeuriger, maar twee lijsten en veel lege rijen in het begin); alleen de beste drie (te weinig voor een selectie); een nieuwe bron met statistieken van spelers (#39); de CSS van de balk kopiëren naar het nieuwe component (twee plekken om gelijk te houden).
- **Later:** de kaart toont sinds 26 oktober 2026 alle doelpuntenmakers van het seizoen en niet meer de beste vijf met gelijkstaanden; zie _De kaart met topscorers toont alle doelpuntenmakers_.
- **Later:** de kaart heet sinds 26 oktober 2026 "Doelpuntenmakers" en niet meer "Topscorers", en het aantal spelers staat onder de kop en niet meer onder de tabel; zie _De kaart heet Doelpuntenmakers, met het aantal spelers onder de kop_.
- **Later:** de kaart telt sinds 27 oktober 2026 per speler (`player_id`) en toont zijn volledige naam, dus twee spelers met dezelfde achternaam zijn twee rijen; een doelpunt zonder speler telt per naam als een eigen rij; zie _Spelers hebben een vaste `id`, en doelpunten verwijzen ernaar_.
- **Later:** zie _Een ranglijst heeft alleen staven als de getallen echt verschillen_ (26 december 2026, #2650) in `designsysteem/`: een staaf staat er alleen nog als het hoogste getal 6 of meer is en het laatste getoonde hoogstens driekwart daarvan.
