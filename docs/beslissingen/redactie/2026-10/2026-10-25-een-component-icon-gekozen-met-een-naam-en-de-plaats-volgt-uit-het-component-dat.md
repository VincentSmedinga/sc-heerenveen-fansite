# Eén component Icon, gekozen met een naam, en de plaats volgt uit het component dat het tekent

- **Datum:** 25 oktober 2026
- **Besluit:** alle pictogrammen zitten in één intern component, `Icon`, met een verplichte `name` uit een vaste lijst (`iconNames`).
  De zon en de maan hebben daarnaast `appearance` (`line` of `filled`); de typen laten `filled` bij een ander pictogram niet toe, zoals `Text` een inleiding alleen bij een `p` toelaat.
  Dat vervangt `ExternalLinkIcon`, dat nu `Icon name="external-link"` is: de grootte, de ruimte en de plaats in de regel staan in `icon/icon.css`, voor alle zeven.
  `Icon` staat niet in de uitvoer van het package.
  De lijn is even dik als de stam van de letters van gewone tekst (0,084 em in Atkinson Hyperlegible Next, gemeten aan de l), ook als het pictogram groter is: de dikte staat in em in `icon.css` en de tekening rekent die om naar zijn eigen maat.
  Het pictogram staat zo dat zijn middelste lijn op de hoogte van de dwarsbalk van de e staat, halverwege de kleine letters, en niet op de grondlijn.
  In een knop is het pictogram iets groter dan in een link (`button .hf-icon`), omdat de vette tekst van een knop een kleine tekening zwak laat lijken; we zagen dat in Storybook op de envelop, de plus, de zon en de maan.
  De lijn wordt daar niet dikker: de pictogrammen blijven in één stijl.
  Een bezoeker of een pagina kiest het pictogram met een prop van het component dat het tekent: `Link` heeft `icon` (`arrow-right`, `external-link`, `arrow-left`), `Button` heeft `icon` (`envelope`, `plus`) en een optie van `SegmentedControl` heeft `icon` (`sun`, `moon`).
  Het component weet waar het pictogram staat: bij een link achter de tekst, behalve `arrow-left` dat ervoor staat, en bij een knop ervoor.
  De gevulde tekening van de zon en de maan is dezelfde tekening met een vulling (`fill="currentColor"`), dus de lijn en de vulling blijven één stijl; de stralen van de zon zijn lijnen zonder oppervlak, dus de vulling verschijnt alleen in de schijf en de sikkel.
  `SegmentedControl` tekent de gevulde tekening op de ingedrukte knop en de lijn op de andere.
  Dat is een tweede aanwijzing naast het gevulde vlak en `aria-pressed`; wie het pictogram niet ziet, mist niets.
- **Waarom:** het is de eenvoudigste vorm die past bij hoe `Text` en `Card` hun uiterlijk kiezen: een lijst met namen en een getypeerde prop.
  Eén bestand met zeven tekeningen en één CSS-bestand houdt de stijl bij elkaar, en een volgend pictogram is een regel erbij.
  Een eigen component per pictogram geeft zeven bestanden met dezelfde kolom code.
  Het pictogram heeft altijd `currentColor`, dus het heeft de kleur en het contrast van de tekst eromheen, ook onder de muis, met de focus en in geforceerde kleuren.
- **Alternatieven:** een component per pictogram (`ArrowRightIcon` en zo verder); meer bestanden en dezelfde regels in elk.
  `Icon` exporteren zodat de site het los kan zetten; dat opent de weg naar een pictogram dat de enige aanwijzing is, terwijl `Link`, `Button` en `SegmentedControl` het pictogram altijd als tweede aanwijzing tekenen.
  Een `filled` als aparte naam (`sun-filled`); dat maakt de lijst langer en laat de twee tekeningen uit elkaar lopen.
- **Later:** zie _Een link naar ons e-mailadres krijgt een envelop vóór de tekst_; `Link` heeft daarnaast `icon="envelope"`, ook vóór de tekst.
- **Later:** zie _De pijl omhoog in een link staat vóór de tekst_ in `designsysteem/`; `Link` heeft daarnaast `icon="arrow-up"`.
