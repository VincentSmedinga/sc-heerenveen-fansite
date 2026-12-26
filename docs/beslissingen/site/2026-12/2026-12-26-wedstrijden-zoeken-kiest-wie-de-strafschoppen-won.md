# Wedstrijden zoeken kiest wie de strafschoppen won, en de links van de standen gebruiken dat

- **Datum:** 26 december 2026
- **Besluit:** Wedstrijden zoeken heeft een filter Strafschoppen met de vakjes Gewonnen, Verloren en Geen strafschoppen (#2630).
  Een link bij een stand in "Uitslagen geteld" opent precies de wedstrijden die de stand telt.
  - **Het adres:** `strafschoppen=gewonnen`, `verloren` en `nee`, meer keer mag.
    Gewonnen en verloren samen staat er als `ja`, zodat oudere adressen blijven werken.
    Een onbekende waarde valt weg.
  - **Wie won:** `resultOf` in `match-result.ts`, dezelfde regel waarmee de kaarten winst en verlies tellen.
  - **De link:** een stand krijgt alleen een keuze over strafschoppen als dezelfde cijfers met twee uitkomsten voorkomen, of alleen een deel van die wedstrijden de stand telt.
    Bij een gelijke stand is dat Gewonnen onder Winst, Verloren onder Verlies en Geen strafschoppen onder Gelijk.
  - **De tekst:** een gelijke stand onder Winst of Verlies zegt "na strafschoppen".
  - **De uitslag van Zoeken** blijft de stand zelf: Gelijk omvat een wedstrijd die met strafschoppen is beslist.
- **Waarom:** een getal dat een link is, opent wat het telt.
- **Nadeel:** wie op zo'n link klikt, ziet in de regel met cijfers boven de resultaten de wedstrijden nog als gelijk.
- **Alternatieven:** geen link bij zo'n stand; alleen de tekst van de link verbeteren; één keuzerondje met vier waarden, terwijl de andere filters van Zoeken groepen vakjes zijn.
- **Later:** de uitslag van Zoeken telt een strafschoppenserie als winst of verlies, dus het genoemde nadeel is weg; zie _Wedstrijden zoeken telt een strafschoppenserie als winst of verlies_ (26 december 2026).
