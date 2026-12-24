# De knop naar boven heeft de kleuren van links in de footer en een eigen kolom in het raster

- **Datum:** 28 oktober 2026
- **Besluit:** het pictogram heeft in rust de kleur van een link (`--hf-colour-text-link`) en onder de muis, ingedrukt en bij focus die van een link onder de muis (`--hf-colour-text-link-hover`).
  De rand (55%) en de vulling (14%) zijn tinten van de kleur van het pictogram, met `color-mix()` op `currentcolor`, zoals bij de themaknop.
  Er komt geen nieuwe kleurrol bij.
  De knop is rond, 44 pixels, met een pictogram van 26 pixels, en heeft dezelfde lijn en toestanden als de themaknop.
  In geforceerde kleuren is de rand `LinkText`, en bij het afdrukken is de knop er niet.
  Heeft de footer een `Page.TopLink`, dan krijgt hij een kolom voor de knop.
  Op een smal scherm staat de knop rechts, op hoogte van de twee regels tekst, en de links eronder.
  Vanaf 40rem staat hij in een derde kolom rechts van de links.
  De links worden gevonden met hun klasse (`.hf-navigation`) en niet meer als laatste kind.
  De zinnen breken pas af onder 22,25rem in plaats van 19,5rem, want naast de knop is minder plaats.
- **Waarom:** de footer is een ander vlak dan de header, dus de kleuren van de themaknop (voor het blauw van de header) passen er niet.
  De rollen van links in de footer halen er al 4,5:1.
  Het pictogram haalt 6,57:1 in rust en 6,66:1 onder de muis met de vulling.
  Dat geldt in licht en in donker, ook op de strepen, gerekend met de tokens van de strepen.
  Een rand en vulling uit `currentcolor` volgen de toestand zonder extra rollen.
  14,1rem tekst, 0,5rem ruimte, 2,75rem knop en 2rem marge is 19,35rem; met de tekstafstand van WCAG 1.4.12 is de tekst 17rem breed en komt het op 22,25rem.
  Onder die breedte mogen de zinnen weer afbreken, zodat ze niet onder de knop lopen en de pagina niet zijwaarts scrolt.
  De knop is het laatste kind van de footer, dus een toetsenbordgebruiker komt hem tegen na de andere links.
  Op een smal scherm staat hij boven de links, dus de volgorde van het toetsenbord en die van het scherm verschillen.
  Dat mag, want WCAG 2.4.3 vraagt een betekenisvolle volgorde en geen gelijke.
  De knop hoort bij het eind van de pagina, dus bij de laatste plek in de volgorde.
  De knop ligt over de strepen: de kinderen van de footer zijn gepositioneerd en liggen daarom boven het deel van de strepen over de footer.
- **Alternatieven:** de kleuren van de themaknop (die zijn gemaakt voor het donkerblauw van de header); nieuwe rollen voor rand en vulling in de footer (meer tokens voor dezelfde tinten); de knop in een hoek van de footer met `position: absolute` (hij schuift dan over de tekst of de links); de knop vóór het menu in de code (de volgorde van het toetsenbord volgt dan het scherm, maar de bezoeker die onderaan komt, tabt eerst door de knop).
- **Later:** zie _De zinnen van de footer breken onder 40rem af waar ze niet passen_ (23 december 2026, #2493): de grenzen 19,5rem en 22,25rem zijn weg.
