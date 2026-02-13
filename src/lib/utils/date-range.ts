/** Parse URL search params to get date range for server-side filtering */
export function getDateRangeFromParams(
  searchParams: Record<string, string | string[] | undefined>
): { from: Date | null; to: Date | null } {
  const period =
    typeof searchParams.period === "string" ? searchParams.period : null;
  if (!period) return { from: null, to: null };

  const now = new Date();
  const to = now;
  let from: Date;

  switch (period) {
    case "1W":
      from = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
      break;
    case "1M":
      from = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
      break;
    case "3M":
      from = new Date(now.getTime() - 90 * 24 * 60 * 60 * 1000);
      break;
    case "6M":
      from = new Date(now.getTime() - 180 * 24 * 60 * 60 * 1000);
      break;
    case "YTD":
      from = new Date(Date.UTC(now.getUTCFullYear(), 0, 1));
      break;
    default:
      return { from: null, to: null };
  }

  return { from, to };
}
