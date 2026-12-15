const DAY = 24 * 60 * 60 * 1000;
export function isStale(fetchedAt: string, now: Date, maxDays = 14): boolean {
  return now.getTime() - new Date(fetchedAt).getTime() > maxDays * DAY;
}
