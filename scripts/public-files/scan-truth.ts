type Size = readonly [columns: number, rows: number];

/**
 * Which tables stand on the pages of "scan-tables.ts --set=real": how many columns each has, and how many rows
 * with a figure in them, those of its head too. Counted by Claude from the pictures of the pages, and not
 * checked by a person. By the name of the file and the place of the page in the list of its pages, counted from
 * 0. A page that is not here has no table.
 */
export const tablesOfScans: Readonly<Record<string, readonly Size[]>> = {
  'dz-1965#1': [[7, 2]],
  // The first of the 13 pages that S41 counted on are those with "#0".
  'dz-1975#0': [
    [2, 6],
    [2, 5],
    [2, 5],
  ],
  'dz-1975#3': [[3, 5]],
  'dz-1985#2': [[5, 5]],
  'dz-1995#0': [[3, 12]],
  'dz-1995#2': [[3, 18]],
  'emro-rc31-3#4': [[6, 5]],
  'es-mapa-1974#1': [
    [9, 15],
    [9, 15],
  ],
  'es-mapa-1974#2': [[9, 45]],
  'es-mapa-1974#3': [
    [7, 24],
    [4, 10],
  ],
  'es-mapa-1974#4': [
    [10, 11],
    [9, 11],
  ],
  'pt-rbe-1950#0': [[11, 3]],
  'pt-rbe-1950#3': [
    [2, 14],
    [5, 14],
    [5, 2],
  ],
  'pt-ibge-liv84084#1': [[8, 76]],
  'pt-ibge-liv84084#2': [[10, 82]],
  'pt-ibge-liv84084#3': [[12, 39]],
  'fr-senat-1970-index#3': [[5, 66]],
  'de-bt-1954#1': [[5, 47]],
  'de-bt-1954#2': [[7, 26]],
  'de-bt-1954#3': [[4, 47]],
  'de-bt-1954#4': [[4, 37]],
  'de-bt-1959#2': [[5, 30]],
  'de-bt-1959#3': [[5, 34]],
  'de-bt-1975#1': [[3, 10]],
  'de-bt-1975#2': [[4, 25]],
  'de-bt-1975#3': [[6, 28]],
  'de-bt-1975#4': [[18, 12]],
  'de-bt-1995#3': [[4, 26]],
  'de-bt-1995#4': [[5, 34]],
  'it-senato-1955#0': [[4, 18]],
  'it-senato-1955#1': [[5, 28]],
  'ntrs-nasa-gov-api-citations-19930091059-downloads-19930091059-pdf#2': [[16, 90]],
  'www-govinfo-gov-content-pkg-CDOC-110hdoc50-pdf-CDOC-110hdoc50-pdf#3': [[4, 21]],
  'www-govinfo-gov-content-pkg-CDOC-110hdoc50-pdf-CDOC-110hdoc50-pdf#4': [[4, 21]],
  'www-govinfo-gov-content-pkg-CDOC-110hdoc50-pdf-CDOC-110hdoc50-pdf#5': [[4, 25]],
};

/**
 * The same for the set "real-aside", counted before any rule of S45 was made. These pages are for judging: whoever
 * makes a rule while looking at them has none left. The first table of "it-senato-1955" lies on its side.
 */
export const tablesAside: Readonly<Record<string, readonly Size[]>> = {
  'de-bt-1954#1': [[5, 37]],
  'de-bt-1954#2': [[6, 38]],
  'de-bt-1959#1': [[5, 33]],
  'de-bt-1975#1': [[4, 27]],
  'de-bt-1995#0': [[3, 7]],
  'de-bt-1995#2': [[5, 31]],
  'dz-1975#2': [[3, 3]],
  'dz-1985#1': [[5, 7]],
  'dz-1995#0': [
    [3, 5],
    [3, 4],
  ],
  'fr-senat-1970-index#2': [[5, 76]],
  'it-senato-1955#0': [[7, 14]],
  'it-senato-1955#1': [[7, 9]],
  'it-senato-1955#2': [[12, 29]],
  'ntrs-nasa-gov-api-citations-19930091059-downloads-19930091059-pdf#1': [[16, 90]],
  'pt-ibge-liv84084#0': [[16, 55]],
  'pt-ibge-liv84084#1': [
    [19, 13],
    [19, 11],
  ],
  'pt-ibge-liv84084#2': [[7, 66]],
  'www-govinfo-gov-content-pkg-CDOC-110hdoc50-pdf-CDOC-110hdoc50-pdf#1': [[4, 21]],
  'www-govinfo-gov-content-pkg-CDOC-110hdoc50-pdf-CDOC-110hdoc50-pdf#2': [[4, 20]],
};

/** Numbered names in two columns, and formulas below each other: as a table or as text, both are right. */
export const eitherWay: ReadonlySet<string> = new Set([
  'dz-1980#0',
  'dz-1980#1',
  'dz-1980#2',
  'dz-1980#3',
  'dz-1980#4',
  'pt-rbe-1950#0',
]);
export const eitherWayAside: ReadonlySet<string> = new Set([
  'dz-1980#0',
  'dz-1980#1',
  'dz-1980#2',
  'pt-rbe-1950#2',
]);
