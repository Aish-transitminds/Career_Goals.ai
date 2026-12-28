/**
 * Application deadline parsing.
 * Catalog deadlines are free text without a year, e.g. "May 31 (Winter) / November 30 (Summer)".
 */

const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];

/**
 * Returns the next upcoming deadline (UTC midnight), or null if no date can be read.
 * A date without a year means its next occurrence; a full YYYY-MM-DD date is used as given.
 */
export function getNextDeadline(
  deadline: string | null | undefined,
  now: Date = new Date()
): Date | null {
  if (!deadline) return null;

  const iso = deadline.match(/\b(\d{4})-(\d{2})-(\d{2})\b/);
  if (iso) {
    const date = new Date(`${iso[0]}T00:00:00Z`);
    return isNaN(date.getTime()) ? null : date;
  }

  const today = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
  const pattern =
    /\b(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\.?\s+(\d{1,2})(?:st|nd|rd|th)?\b(?:,?\s+(\d{4})\b)?/gi;

  const times = [...deadline.matchAll(pattern)].map((match) => {
    const month = MONTHS.indexOf(match[1].toLowerCase());
    const day = Number(match[2]);
    if (match[3]) return Date.UTC(Number(match[3]), month, day);
    const thisYear = Date.UTC(now.getUTCFullYear(), month, day);
    return thisYear >= today ? thisYear : Date.UTC(now.getUTCFullYear() + 1, month, day);
  });

  return times.length > 0 ? new Date(Math.min(...times)) : null;
}
