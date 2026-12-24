# Het nieuwste artikel is een kaart bovenaan de homepage, en elk artikel heeft een eigen pagina

- **Datum:** 25 oktober 2026
- **Besluit:** het nieuwste artikel staat als kaart "Van de redactie" bovenaan de hoofdkolom van de homepage, en elk artikel heeft een eigen pagina op `/redactie/<slug>`.
- **Waarom:** bij de lancering stelt de redactie zich zo voor, en een eigen adres is te delen.
  De kaart staat boven het nieuws omdat het eerste artikel een aankondiging is; zonder artikel verdwijnt hij.
- **Alternatieven:** een kaart in de zijbalk (rustiger, maar een aankondiging valt dan minder op); alleen een pagina met een link in de footer en bij Over ons (de homepage blijft puur nieuws, maar niemand vindt het artikel).
- **Hoe:** de kaart is het component `ArticleCard` van het designsysteem, de pagina gebruikt `Article`.
  De titel en "Lees verder" in de kaart gaan naar dezelfde pagina; de naam van "Lees verder" noemt het artikel, zodat de link ook los begrijpelijk is.
  De kaart telt niet mee voor de tien koppen van "Laatste nieuws".
  Een artikel krijgt geen eigen afbeelding bij een gedeelde link; het heeft hetzelfde plaatje als elke pagina: het schild op het donkerblauw van de kop, zoals de app-iconen (zie _Het schild van de site, als PNG van ons eigen domein, is de afbeelding bij het delen van links_).
  De projecteigenaar koos dit op 25 oktober 2026; het issue (#263) zegt dat "geen afbeelding bij de link" geen eigen afbeelding per artikel betekende.
  Een eigen afbeelding per artikel kan later.
- **Later:** zie _De homepage en het nieuws zijn twee pagina's, en het forum staat bovenaan de zijbalk van de homepage_ (1 november 2026): het nieuwste artikel staat ook als nieuwsregel in de zijbalk van `/nieuws`.
