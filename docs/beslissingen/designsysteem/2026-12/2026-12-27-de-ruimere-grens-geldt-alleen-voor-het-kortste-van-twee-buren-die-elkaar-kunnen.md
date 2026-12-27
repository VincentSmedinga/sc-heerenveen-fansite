# De ruimere grens geldt alleen voor het kortste van twee buren die elkaar kunnen raken

- **Datum:** 27 december 2026
- **Besluit:** een stand boven de balk Wedstrijdverloop staat er weer vanaf 1,6 rem ("1–0"), 2,15 rem ("10–0") of 2,7 rem ("10–10") (#2766).
  Kunnen twee standen minder dan 0,25 rem (4 pixels) uit elkaar komen, dan krijgt een van de twee de ruimere grens van 1,8, 2,35 of 2,9 rem.
  Dat is het stuk dat het kortst is ten opzichte van die ruimere grens, en bij gelijk het latere.
  `score-bar.ts` merkt dat stuk; de breedtes blijven containerquery's in de CSS.
  Twee stukken met een kort stuk ertussen tellen ook als buren: de stand van dat korte stuk kan verborgen zijn.
- **Waarom:** de ruimere grens voor elk stuk liet veel standen weg die niemand raakten.
  Twee standen houden minstens 4 pixels, ook als daardoor een enkele stand wegblijft die er vóór #2757 stond.
  Met de ruimere grens als maat houden ook "9–0" en "10–0" naast elkaar die 4 pixels; met de oude grens als maat blijft er soms 3,7 over.
- **Gevolg:** op 320 pixels tonen 38 van de 1.217 wedstrijden met een balk een stand niet die er vóór #2757 wel stond (kopie van acceptatie van 26 december 2026).
- **Alternatieven:** overal de oude grenzen (verliest niets, maar zet twee standen soms 1,2 pixels van elkaar, zodat ze lezen als "0–00–1"); alleen directe buren tellen (dan staan in 7 wedstrijden twee standen 3,45 pixels van elkaar).
