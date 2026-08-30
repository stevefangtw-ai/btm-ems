/**
 * Counts excursion *events* rather than raw over-limit intervals: consecutive
 * intervals at or above `limitKw` collapse into a single excursion, matching
 * what a duty operator would actually experience as "one alert".
 */
export function countExcursions(kw: number[], limitKw: number): number {
  let events = 0;
  let inExcursion = false;
  for (const v of kw) {
    if (v >= limitKw) {
      if (!inExcursion) events++;
      inExcursion = true;
    } else {
      inExcursion = false;
    }
  }
  return events;
}

export function alertsPerWeek(
  kw: number[],
  stepMin: number,
  limitKw: number,
): number {
  const events = countExcursions(kw, limitKw);
  const intervalsPerWeek = (7 * 24 * 60) / stepMin;
  const weeks = kw.length / intervalsPerWeek;
  return events / weeks;
}
