# Een link naar ons e-mailadres krijgt een envelop vóór de tekst

- **Datum:** 25 oktober 2026
- **Besluit:** een link naar ons e-mailadres (`mailto:`) krijgt een envelop vóór de tekst, met `icon="envelope"` van `Link`.
  Dat is één naam meer in `linkIcons`, met de plaats `before`, zoals `arrow-left`; er is geen nieuwe prop.
  Op de site zijn dat de twee kaarten op `/bronnen`, de melding bij een mislukte verzending op `/contact`, en de `EmailLink` van `/over-ons` en `/privacy` en de link op `/toegankelijkheid`.
  Een adres dat als gewone tekst staat, zoals dat van de ingelogde beheerder, is geen link en krijgt geen envelop.
- **Waarom:** de envelop zegt dat de link een mail opent, en dat is anders dan een link naar een pagina.
  Hij zegt wat de link doet, en staat daarom vóór de tekst, zoals het pictogram bij een knop; een pijl wijst vooruit, een envelop niet.
  Een regel in `Link` die uit het adres `mailto:` afleidt, is minder expliciet dan een optie, en de pagina kiest haar pictogram al overal met `icon`.
- **Alternatieven:** geen pictogram bij `mailto:`-links (zoals na #239); de envelop achter het adres (volgens de regel voor links).
- **Hoe:** een adres is één lang woord zonder spaties, dus de groep die niet afbreekt (`hf-icon-head`) zou het hele adres onbreekbaar maken en bij 320 pixels en grote letters over de rand van de kaart duwen.
  `attachIcon` krijgt daarom `keep: 'letter'`: de envelop blijft alleen bij de eerste letter van het adres, en de rest mag afbreken.
  `link.css` zet `overflow-wrap: anywhere` op een link naar `mailto:`, zodat het adres heel op een eigen regel staat en alleen afbreekt als het langer is dan de regel.
  De naam van de link blijft het adres alleen, want de envelop is `aria-hidden`, en hij heeft de kleur van de tekst, dus ook bij de muis erover, bij de focus en in geforceerde kleuren.
- **Later:** zie _Een bron voorstellen kan met het contactformulier, met het onderwerp al gekozen_ in `site/` (17 december 2026); de kaart "Mis je een bron?" op `/bronnen` heeft geen mailadres meer, dus alleen de kaart "Ben je zelf een bron?" heeft er nog een, met de envelop.
- **Later:** zie _Bezoekers schrijven ons met het contactformulier, ons adres staat alleen in de foutmelding_ en _De regel Help mee heeft een envelop achter de tekst, geen pijl_ in `site/` (26 december 2026); van de links naar ons adres is alleen die in de foutmelding over.
