# Een controle wordt niet losser zonder oorzaak

- **Datum:** 29 november 2026
- **Besluit:** bij de `200` zonder JSON toont de controle eerst wat de host antwoordde.
  Tijd en eisen blijven gelijk.
- **Waarom:** we weten niet wat de host stuurde.
  Langer wachten kan een echte fout verbergen.
- **Alternatieven:** ook langer wachten; eerst navraag doen bij de host.
- **Later:** de oorzaak is nu bekend: de wachtpagina van de host.
  Zie _Bij de wachtpagina controleert de deploy vanaf de host_ (29 november 2026).
  De eisen blijven gelijk, en na de wachtpagina is er opnieuw dezelfde tijd.
