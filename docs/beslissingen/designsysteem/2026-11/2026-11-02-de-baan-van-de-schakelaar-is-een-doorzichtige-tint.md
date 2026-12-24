# De baan van de schakelaar is een doorzichtige tint

- **Datum:** 2 november 2026
- **Besluit:** `--hf-colour-background-track` is `color-mix(in srgb, <zwart of wit> n%, transparent)`, in licht en in donker (#628).
  - **In licht** is het zwart met 6% (een schaduw van de ondergrond), **in donker** wit met 10% (een lichtere tint ervan).
    Zwart en wit laten de tint van de ondergrond intact, dus de baan blijft blauw op blauw en zand op zand.
    Een grijs, zoals grijs-400 met 20% (de eerste keuze, naast blauw-300 met 15% in donker), werd op een blauwe ondergrond grijs.
    `--hf-colour-black` is nieuw, als primitief naast `--hf-colour-white`: het is geen stap uit een schaal, dus het issue noemde het niet.
    De sterkte is op het oog gekozen, na twee keer te licht: eerst 15% en 10%, dan 20% en 15%.
    De baan was in licht tussen 1,09:1 (warm) en 1,33:1 (wit) van de ondergrond en in donker tussen 1,00:1 (sterk en warm, de baan was daar onzichtbaar) en 1,47:1.
    Nu is hij in licht 1,14:1 en in donker tussen 1,30:1 en 1,33:1.
    Sterker kan niet veel: de rand van de knop haalt 3:1 tegen de baan tot ongeveer 6% in licht en 12% in donker, en de letters van de andere keuzes (grijs-600) halen 4,5:1 tot ongeveer 7% in licht.
  - **De ondergrens** is 1,1:1 van de pagina en van elk vlak, zodat de baan als een groef te zien blijft.
    De verhoudingen voor de rand en de letters zijn er al bij 5%, en zeggen niets over de zichtbaarheid van de baan zelf, dus die ondergrens is onze keuze.
  - **De verhoudingen** gelden over de pagina, wit, `soft`, `strong` en `warm`, in licht en in donker: de rand van de knop 3:1 tegen de baan en tegen de knop, de letters van de opties 4,5:1 op de baan, en 4,5:1 voor de gekozen keuze op de knop.
    `segmented-control-css.test.ts` legt de baan met een kleine hulpfunctie over elk vlak en meet die uitkomsten, in plaats van één kleur.
  - **Zonder `light-dark()` of `color-mix()`** houdt de baan de oude vaste kleur: grijs-200, uit het blok `@supports not (color: light-dark(#000, #fff))` in `colour.css`.
    Elke browser met `light-dark()` kent ook `color-mix()`, dus één blok is genoeg.
  - **Een tint is geen stap uit een schaal:** wat de baan op een ondergrond wordt, verschilt per ondergrond.
    Dat nemen we aan, zoals bij de strepen.
- **Waarom:** de vaste baan was warm grijs en lag op een zachte kaart (blauw-50) op een koele blauwe ondergrond, en dat zag er mis uit.
  Een tint neemt de kleur van de ondergrond over, dus de baan past op de pagina en op elk vlak, ook een vlak dat er later bijkomt, zonder dat `Card` iets hoeft te zetten.
  In donker was de baan op de sterke en de warme kaart (blauw-800) even donker als de kaart en dus onzichtbaar; een lichte tint maakt hem daar wel een groef.
- **Nadeel:** de uitkomst is geen vaste kleur uit het palet, dus er is geen vaste tabelrij met een verhouding voor de baan: de test meet elke ondergrond.
- **Alternatieven:** een grijs of een blauw uit een schaal als tint (de baan wordt dan grijs of vlak op een blauwe ondergrond); een vaste kleur per vlak, gezet door `Card` (echte paletkleuren en eenvoudige metingen, maar elke nieuwe ondergrond vraagt een nieuwe regel); de baan laten zoals hij is; in donker een donkere tint (blauw-950, onzichtbaar op de pagina, die dezelfde kleur heeft); zwart in donker (dezelfde reden, en een groef die donkerder is dan de pagina bestaat niet).
