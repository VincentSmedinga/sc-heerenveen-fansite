const columns = ['De gegevens', 'Vorm', 'Eerst', 'Naar meer', 'Op een telefoon', 'Kleur']

// One row per kind of data: the cells in the order of `columns`.
const rows = [
  [
    'Een tot vier totalen',
    'Kerngetallen',
    'Het antwoord van de pagina eerst; één getal of één paar',
    '–',
    'Twee bij twee',
    '–',
  ],
  [
    'Een ranglijst met echte verschillen (hoogste waarde ongeveer 6 of meer)',
    'Ranglijst. Als tabel: plaats, naam en het kerngetal vet, en een balk alleen bij één aantal met echte verschillen. Als balkenlijst: zonder plaatsnummers, zoals de korte kaarten op Spelers en Fjouwer',
    'De eerste 5 plaatsen (10 voor het begin van een lijst aller tijden), met een regel erboven: "De top 5 van N …"',
    'Eén link onderaan: "Alle N …"',
    'Naam en kerngetal blijven, andere kolommen achter "Toon meer"',
    'Balk groen, want het is een aantal',
  ],
  [
    'Kleine aantallen met veel gelijke standen (hoogste waarde 3 of minder, of de meeste rijen 1)',
    'Een lijst van de gebeurtenissen, of namen per waarde ("Eén keer: …")',
    'De gebeurtenissen van het seizoen; geen plaats, geen balk',
    'De pagina met de gebeurtenissen',
    'Dezelfde lijst',
    '–',
  ],
  [
    'Gebeurtenissen (doelpunten, kaarten, wedstrijden, mijlpalen, records)',
    'Lijst; de wedstrijd kort (ShortMatch) als detail, volledig (Match) als het onderwerp',
    'De nieuwste 5 eerst',
    'Een pagina per seizoen gegroepeerd, met het aantal in de kop',
    'Dezelfde lijst',
    'De uitslag gekleurd naar de afloop',
  ],
  [
    'Een reeks in de tijd',
    'Vanaf 4 waarden een grafiek (een lijn per seizoen, staven per wedstrijd), van oud naar nieuw; daaronder een zin of een lijst',
    'De grafiek en één zin met het antwoord',
    'De cijfers in een uitklapper "Per …"',
    'De grafiek houdt haar schaal',
    'Eén kleur; onbekend gearceerd of gestippeld',
  ],
  [
    'Delen van een geheel',
    '2 tot 5 delen: één verdeelde balk met een zin; meer: een lijst op aantal onder die balk',
    'De balk en de top van de lijst',
    '"Alle N …"',
    'Hetzelfde',
    'Kleuren van de afloop, met een letter of woord bij elk deel',
  ],
  [
    'Een vergelijking van twee (voor en tegen, thuis en uit, wij en zij)',
    'Staven in paren op één as, of één verdeelde balk; een tabel met dezelfde twee kolommen',
    'Beide tegelijk',
    '–',
    'Hetzelfde',
    'Groen en rood voor voor en tegen; blauw voor ons, grijs voor hen',
  ],
  [
    'Een resultatenoverzicht (gespeeld, winst, gelijk, verlies, doelpunten, punten)',
    'Tabel in die volgorde, het kerngetal als laatste en vet',
    'Alle rijen van een seizoen; 5 van een lijst aller tijden',
    'De lijstpagina',
    'Winst, gelijk en verlies achter "Toon meer", nooit het antwoord; op een lijstpagina alle kolommen met de naam die blijft staan',
    'Onze rij gemarkeerd',
  ],
  [
    'Veel cijfers per rij',
    'Een eigen pagina: sorteerbaar, met kolomgroepen',
    '–',
    '–',
    'Eén groep kolommen tegelijk',
    '–',
  ],
  ['Feiten over één ding', 'Lijst van namen en waarden', 'Alles', '–', 'Naam boven waarde', '–'],
]

/**
 * The table of the page "Gegevens tonen": which form fits which kind of data. Where the table
 * has no room for its six columns, each row stands on its own with the name of the column
 * before each value (docs.css). The roles keep it a table for a screen reader then too, because
 * a browser may drop them from an element that is no longer displayed as a table.
 */
export const DataFormsTable = () => (
  <div className="_hf-docs-forms">
    <table role="table">
      <caption className="hf-visually-hidden">Welke vorm bij welke gegevens past</caption>
      <thead role="rowgroup">
        <tr role="row">
          {columns.map((column) => (
            <th key={column} role="columnheader" scope="col">
              {column}
            </th>
          ))}
        </tr>
      </thead>
      <tbody role="rowgroup">
        {rows.map(([data, ...cells]) => (
          <tr key={data} role="row">
            <th role="rowheader" scope="row">
              {data}
            </th>
            {cells.map((cell, index) => (
              <td key={columns[index + 1]} role="cell">
                <span aria-hidden="true">{columns[index + 1]}: </span>
                {cell}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  </div>
)
