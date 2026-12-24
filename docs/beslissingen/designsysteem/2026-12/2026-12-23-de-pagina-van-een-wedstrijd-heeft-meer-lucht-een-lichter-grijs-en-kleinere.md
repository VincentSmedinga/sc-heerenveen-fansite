# De pagina van een wedstrijd heeft meer lucht, een lichter grijs en kleinere uitslagen

- **Datum:** 23 december 2026
- **Besluit:** de onderdelen van de pagina van een wedstrijd krijgen wat meer ruimte (#2476).
  - **`MatchPitch`:** in een `Card` staat er tussen de kop en het veld evenveel wit als boven de kop: 24 pixels, en 16 op een scherm smaller dan 40 rem.
    Breken de clubs onder de kop af, dan geldt dat wit onder de clubs.
  - **Uitleg onder het veld:** 16 pixels tussen het veld en de uitleg in plaats van 8, en 8 pixels tussen de regels in plaats van 4.
    Het rondje van het voorbeeld telt zijn ring mee boven en onder.
  - **`MatchHeader`:** een kaart met de kop heeft boven en onder 16 pixels in plaats van 12.
    Onder de regel met de dag en de competitie staan 8 pixels in plaats van 4.
    De balk Wedstrijdverloop staat de gemiddelde ruimte van de stroom eronder, in plaats van de kleine.
  - **`RoundResults`:** de rijen staan in de kleine tekst, met 4 pixels naast de stand in plaats van 12.
    De grens van 15em voor lopende tekst telt nu in die kleine tekst.
  - **Grijs:** `--hf-colour-club-theirs` is in licht de nieuwe tint grey-550 (`#77726a`).
- **Waarom:** de pagina oogt rustiger.
  In ronde 17 breekt op 390 pixels geen rij meer af (was 1 van 8), en op 1280 pixels 2 (was 4).
  Met 8 pixels naast de stand waren dat er 3.
- **Alternatieven:** grey-500 (wit haalt daar 4,21:1); 8 pixels naast de stand; alleen de ruimte naast de stand smaller maken; 24 pixels boven en onder de kop op een breed scherm (twee keer zo veel als nu).
