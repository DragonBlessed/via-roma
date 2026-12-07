import {
  HISTORICAL_PERIODS,
  type HistoricalPeriod,
} from "../data/historicalPeriods";


export type ParsedConstructionPeriod = {
  raw: string;
  authority: string;
  startYear: number;
  endYear: number;
};


function historicalYear(
  value: string,
  era: string
): number {

  const year =
    Number(value);

  if (
    era.toUpperCase() === "BCE"
  ) {
    return -year;
  }

  return year;
}


function orderedRange(
  first: number,
  second: number
): [number, number] {

  return [
    Math.min(
      first,
      second
    ),

    Math.max(
      first,
      second
    ),
  ];
}


/**
 * Parses the common Itiner-e constructionPeriod
 * formats used by Via Roma.
 *
 * Examples:
 *
 * Claudius (46 CE)
 * Trajan (98-117 CE)
 * Manius Aquilius (129-126 BCE)
 * Augustus (3 BCE)
 *
 * Ambiguous/non-numeric values deliberately
 * return null rather than being guessed.
 */
export function parseConstructionPeriod(
  value:
    string |
    null |
    undefined
): ParsedConstructionPeriod | null {

  if (
    typeof value !== "string"
  ) {
    return null;
  }


  const trimmed =
    value.trim();


  if (!trimmed) {
    return null;
  }


  const parenthetical =
    trimmed.match(
      /^(.*?)\s*\(([^()]*)\)\s*$/
    );


  if (!parenthetical) {
    return null;
  }


  const authority =
    parenthetical[1]
      .trim();


  let dateText =
    parenthetical[2]
      .trim();


  // Normalize dash characters.
  dateText =
    dateText
      .replace(
        /[–—−]/g,
        "-"
      );


  // Remove simple "ca." notation.
  dateText =
    dateText.replace(
      /\bca\.?\s*/gi,
      ""
    );


  // -------------------------------------------
  // Mixed-era range
  //
  // Example:
  // 3 BCE-14 CE
  // -------------------------------------------

  const mixedEraRange =
    dateText.match(
      /^(\d+)\s*(BCE|CE)\s*-\s*(\d+)\s*(BCE|CE)$/i
    );


  if (mixedEraRange) {

    const first =
      historicalYear(
        mixedEraRange[1],
        mixedEraRange[2]
      );


    const second =
      historicalYear(
        mixedEraRange[3],
        mixedEraRange[4]
      );


    const [
      startYear,
      endYear,
    ] =
      orderedRange(
        first,
        second
      );


    return {
      raw:
        trimmed,

      authority,

      startYear,

      endYear,
    };
  }


  // -------------------------------------------
  // Shared-era range
  //
  // Examples:
  // 98-117 CE
  // 129-126 BCE
  // -------------------------------------------

  const sharedEraRange =
    dateText.match(
      /^(\d+)\s*-\s*(\d+)\s*(BCE|CE)$/i
    );


  if (sharedEraRange) {

    const era =
      sharedEraRange[3];


    const first =
      historicalYear(
        sharedEraRange[1],
        era
      );


    const second =
      historicalYear(
        sharedEraRange[2],
        era
      );


    const [
      startYear,
      endYear,
    ] =
      orderedRange(
        first,
        second
      );


    return {
      raw:
        trimmed,

      authority,

      startYear,

      endYear,
    };
  }


  // -------------------------------------------
  // Single year
  //
  // Example:
  // 46 CE
  // -------------------------------------------

  const singleYear =
    dateText.match(
      /^(\d+)\s*(BCE|CE)$/i
    );


  if (singleYear) {

    const year =
      historicalYear(
        singleYear[1],
        singleYear[2]
      );


    return {
      raw:
        trimmed,

      authority,

      startYear:
        year,

      endYear:
        year,
    };
  }


  // Do not guess ambiguous values such as:
  //
  // Julius Caesar
  // Byzantine
  // Tetrarchy or later
  // 193-211/222-235 CE
  return null;
}


/**
 * Inclusive range-overlap check.
 *
 * Period boundaries intentionally may overlap.
 */
export function rangesOverlap(
  firstStart: number,
  firstEnd: number,
  secondStart: number,
  secondEnd: number
): boolean {

  return (
    firstStart <= secondEnd &&
    secondStart <= firstEnd
  );
}


/**
 * Determines whether an Itiner-e construction
 * attribution overlaps a Via Roma historical
 * period.
 *
 * This represents chronology EVIDENCE only.
 * It does not mean the road operated only
 * during this period.
 */
export function constructionPeriodMatches(
  constructionPeriod:
    string |
    null |
    undefined,

  historicalPeriod:
    HistoricalPeriod
): boolean {

  const parsed =
    parseConstructionPeriod(
      constructionPeriod
    );


  if (!parsed) {
    return false;
  }


  return rangesOverlap(
    parsed.startYear,
    parsed.endYear,

    historicalPeriod.startYear,
    historicalPeriod.endYear
  );
}


/**
 * Returns all Via Roma periods associated
 * with a construction attribution.
 *
 * More than one period may match when evidence
 * overlaps a period boundary.
 */
export function matchingHistoricalPeriods(
  constructionPeriod:
    string |
    null |
    undefined
): HistoricalPeriod[] {

  return HISTORICAL_PERIODS.filter(
    (period) =>
      constructionPeriodMatches(
        constructionPeriod,
        period
      )
  );
}