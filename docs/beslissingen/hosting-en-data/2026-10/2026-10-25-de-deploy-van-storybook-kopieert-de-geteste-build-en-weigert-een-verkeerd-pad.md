# De deploy van Storybook kopieert de geteste build en weigert een verkeerd pad

- **Datum:** 25 oktober 2026
- **Besluit:** de taak `Build Storybook` bewaart de build als artifact `storybook`, en de taak die deployt kopieert dat artifact in plaats van opnieuw te bouwen.
  Die taak stopt (rood) als `DEPLOY_PATH` niet de document root van het subdomein is, een absoluut pad dat eindigt op `/domains/ds.heerenveen.org/public_html`.
  Ze stopt ook als de build leeg is of `index.json` of `manifests/components.json` mist.
  rsync laat `.well-known/`, `.htaccess` en `cgi-bin/` van de host staan.
  Na het kopiëren moeten `https://ds.heerenveen.org/index.json` en `https://ds.heerenveen.org/manifests/components.json` met 200 antwoorden en hetzelfde zijn als in de build.
- **Waarom:** `rsync --delete` maakt de doelmap leeg.
  Een geheim met een verkeerd of leeg pad mag daarom nooit tot een kopie leiden.
  Wat live gaat, is precies wat de controle op `--lightningcss` goedkeurde.
  Het vergelijken met de build bewijst dat de nieuwe versie live staat, niet alleen dat er iets antwoordt.
- **Let op:** op de gedeelde hosting kan de sleutel van deze deploy niet tot één map beperkt worden zonder `rrsync` en een aangepast `authorized_keys`.
  De sleutel is wel eigen aan deze deploy en los in te trekken; de beperking is de controle van het pad hierboven.
- **Alternatieven:** de deploy opnieuw laten bouwen (twee builds die kunnen verschillen); alleen controleren of `index.json` antwoordt.
- **Later:** zie _De controle van de statische bestanden is een script in Node_ (29 november 2026): de controle na het kopiëren is een script, dat bij een fout toont wat de host antwoordde.
  Wat ze eist en hoe lang ze wacht, is hetzelfde.
- **Later:** zie _Bij de wachtpagina controleert de deploy vanaf de host_ (29 november 2026): krijgt de runner de wachtpagina, dan vraagt de controle beide bestanden vanaf de host op.
  Wat ze eist, blijft gelden.
