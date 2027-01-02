# De balk Wedstrijdverloop is weer dun, zonder letters en legenda

- **Datum:** 2 januari 2027
- **Besluit:** de balk Wedstrijdverloop (`MatchScoreBar`) heeft geen letters V, G en A en geen legenda, en zijn stukken zijn weer dun (#3097).
  - De stukken houden de volle kleur van de uitslag, en de standen erboven houden de kleur van hun uitslag.
  - Met geforceerde kleuren zijn de stukken weer gevuld, een gelijke stand in `GrayText`.
  - De balk is een uitzondering op de regel dat elk groen, grijs en rood deel een letter heeft.
    Alle andere balken houden hun letters.
- **Waarom:** de letters maakten de balk hoog, en met de legenda trok hij bovenaan de pagina te veel aandacht.
  De stand staat boven de meeste delen van de balk, en de doelpuntenmakers met hun minuut staan erboven.
  Dezelfde informatie staat dus als tekst op de pagina, zodat kleur niet het enige teken is (WCAG 2.2, 1.4.1).
  Zonder letters voegt de legenda daarvoor niets toe.
- **Nadeel:** op een stuk dat te smal is voor zijn stand zegt op de balk alleen de kleur iets.
  Wie de stand daar wil weten, telt de doelpunten erboven.
- **Alternatieven:** de letters houden; ook de lichtere kleur en de standen in de gewone tekstkleur terugzetten; de kleine legenda van vóór #1875, met gekleurde vakjes zonder letter.
