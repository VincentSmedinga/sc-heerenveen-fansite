# De kaart Doelpuntenmakers tegen een club houdt haar top 5 en linkt naar een pagina met alle spelers

- **Datum:** 17 december 2026
- **Besluit:** de kaart "Doelpuntenmakers tegen …" op de pagina van een club houdt haar top 5, en heeft er onder aan een link naar een pagina met alle spelers die tegen die club scoorden (#727).
  - **De pagina:** `/tegenstanders/<club>/doelpuntenmakers`, het adres van de pagina van de club met één Nederlands woord erachter, gebouwd met `ListPage` en `ListLink` van de lijstpagina's (#2055).
    Een club zonder de kaart (minder dan 5 gespeelde wedstrijden met een uitslag, `hasClubScorers`), een onbekende club en een onbekende of dubbele `?competitie=` zijn "niet gevonden".
  - **De telling:** dezelfde als die van de kaart: `meetingsOf` en `topScorersOf` van de keuze, dus de top van de pagina is de top van de kaart.
    Elke speler heeft een rij en een gedeelde plaats staat er één keer; een rij klapt niet open.
  - **De link op de kaart:** "Alle 12 spelers die tegen RKC Waalwijk scoorden", met de keuze van competitie.
    Hij staat er alleen als de top 5 spelers weglaat, en niet op de afbeelding om te delen.
  - **De sitemap:** de pagina staat erin voor elke club met minstens `clubScorersMinimum` gespeelde wedstrijden, naast de pagina van de club.
- **Waarom:** de grens van vijf plaatsen liet spelers met één doelpunt verdwijnen, en bij een club als RKC Waalwijk scoorden er zo'n twintig één keer.
  Zo doen de lijsten op Spelers het ook: de kaart houdt de top en linkt naar de hele lijst.
  Alles op de kaart tonen maakt de smalle zijkolom te lang.
- **Alternatieven:** alle spelers op de kaart tonen (de rij van spelers met één doelpunt wordt erg lang); een eigen onderdeel in het menu; de pagina en de link in twee issues (de een toont zonder de ander niets).
- **Keuzes bij het bouwen** (17 december 2026):
  - De pagina telt de keuze zoals de kaart en de pagina van de club dat doen, zonder `choiceFor`: een club die we alleen in de beker troffen, geeft bij de Eredivisie de zin "We hebben geen doelpuntenmakers van deze wedstrijden." en niet een andere keuze.
  - De sitemap gebruikt het aantal gespeelde wedstrijden van de lijst met clubs.
    Dat telt ook een gespeelde wedstrijd zonder uitslag, die `hasClubScorers` niet telt: in dat zeldzame geval staat een pagina in de sitemap die "niet gevonden" geeft.
    Alle clubs laden voor de sitemap is te veel voor deze grens.
  - De bezoekteller telt de pagina niet, alleen de pagina van de club zelf (`withoutCount` in `src/visits.test.ts`).
  - De balk onder het menu markeert Tegenstanders, met een eigen route in `app/@subnav`; de balk "Op deze pagina:" is er niet, want de pagina heeft één kaart.
- **Later:** sinds 22 december 2026 telt de site niet meer zelf (zie _De site telt zelf geen bezoeken meer_ in `redactie/`): de regel over de bezoekteller vervalt.
- **Later:** zie _Een top 5 houdt een gelijke stand tot drie namen, en een grotere groep wordt een zin_ (25 december 2026, #2611): de top 5 laat ook een grote groep op de vijfde plaats weg.
