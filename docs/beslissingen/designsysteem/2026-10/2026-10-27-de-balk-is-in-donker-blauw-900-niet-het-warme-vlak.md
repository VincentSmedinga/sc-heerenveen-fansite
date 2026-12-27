# De balk is in donker blauw-900, niet het warme vlak

- **Datum:** 27 oktober 2026
- **Besluit:** in licht heeft de balk het warme vlak (zand) en zijn rand, in donker blauw-900, een trede donkerder dan de header.
  De balk heeft eigen rollen in `colour.css`: `--hf-colour-background-shortcuts`, `--hf-colour-border-shortcuts`, `--hf-colour-text-shortcuts-label`, `--hf-colour-text-shortcuts-link`, `--hf-colour-text-shortcuts-link-hover` en `--hf-colour-background-shortcuts-pressed`.
  De focusrand is de gewone (`--hf-colour-focus`).
- **Waarom:** het warme vlak is in donker blauw-800, net als de header, dus de balk zou daar met de header één vlak lijken.
  Blauw-900 houdt de balk als een aparte strook onder de header.
  De projecteigenaar koos deze variant (B) boven het warme vlak zoals het is (A).
- **Hoe:** het ontwerp rekende op blauw-800; op blauw-900 haalt het label (blauw-200) 10,65:1, een link (blauw-300) 7,9:1, een link onder de muis (blauw-200) 10,65:1, en de focusrand (blauw-300) 7,9:1 op de balk en 5,55:1 op de ingedrukte vulling.
  De ingedrukte vulling is blauw-700 voor 70% over de balk, en een link (blauw-200) haalt daar 7,47:1.
  In licht blijven de waarden van het ontwerp: label 7,61:1, link 7,68:1, link onder de muis 10,22:1, en de focusrand 3,85:1 op de balk en 3,20:1 op de ingedrukte vulling.
  Geen waarde moest veranderen.
  Alle paren staan in de contrasttabellen van Tokens/Kleur.
- **Nadeel:** de gevulde achtergrond van een ingedrukte link haalt geen 3:1 tegen de balk zelf (ongeveer 1,2:1 in licht en in donker).
  Dat is zo in het ontwerp, en het is bewust: de vulling is de reactie op een druk van een vinger en blijft niet staan, dus ze hoeft geen toestand te dragen.
  Wat de link aanwijst, haalt de eis wel: de tekst op de vulling (8,49:1 in licht, 7,47:1 in donker) en de focusrand erop (3,2:1 in licht, 5,55:1 in donker).
- **Alternatieven:** het warme vlak zoals het is, blauw-800 (A); dan lijkt de balk een verlengstuk van de header en is hij gelijk aan de warme kaart, maar hij valt minder op.
- **Later:** zie _In donker zijn de vier vlakken van een kaart vier stappen van hetzelfde blauw_: het warme vlak is in donker nu blauw-700, lichter dan de header, en niet meer gelijk aan blauw-800; de balk blijft blauw-900.
- **Later:** zie _Indrukken en focus delen één vorm in alle navigatie_ (27 december 2026): de vulling is nu zand-300 voor 75% over de balk in licht en blauw-50 voor 9% over blauw-900 in donker, en verschijnt ook met de focus.
  De contrasten hierboven voor de ingedrukte vulling zijn daarmee anders: ze staan in de contrasttabellen van Tokens/Kleur.
