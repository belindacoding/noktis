import { normalizeSymbol } from "./forex";

export interface ParsedTrade {
  externalId: string;
  symbol: string;
  direction: "long" | "short";
  lotSize: number;
  entryPrice: number;
  exitPrice: number;
  stopLoss?: number;
  takeProfit?: number;
  profitLoss: number;
  commission: number;
  swap: number;
  openedAt: Date;
  closedAt: Date;
}

export interface ParseResult {
  trades: ParsedTrade[];
  errors: { row: number; message: string }[];
  skipped: number;
}

/**
 * Detect CSV format from header row
 */
export function detectCsvFormat(
  headers: string[]
): "mt4" | "mt5" | "ctrader" | "unknown" {
  const headerStr = headers.join(",").toLowerCase();

  if (
    headerStr.includes("ticket") &&
    headerStr.includes("open time") &&
    headerStr.includes("close time")
  ) {
    return "mt4";
  }
  if (
    headerStr.includes("position") &&
    headerStr.includes("time") &&
    headerStr.includes("deal")
  ) {
    return "mt5";
  }
  if (
    headerStr.includes("position id") &&
    headerStr.includes("opening time") &&
    headerStr.includes("closing time")
  ) {
    return "ctrader";
  }
  return "unknown";
}

/**
 * MT4 Account History CSV parser
 */
export function parseMT4Csv(csvContent: string): ParseResult {
  const trades: ParsedTrade[] = [];
  const errors: { row: number; message: string }[] = [];
  let skipped = 0;

  const lines = csvContent.trim().split("\n");

  const headerIndex = lines.findIndex(
    (line) =>
      line.toLowerCase().includes("ticket") &&
      line.toLowerCase().includes("open time")
  );

  if (headerIndex === -1) {
    return {
      trades: [],
      errors: [{ row: 0, message: "Could not find MT4 header row" }],
      skipped: 0,
    };
  }

  const dataLines = lines.slice(headerIndex + 1);

  for (let i = 0; i < dataLines.length; i++) {
    const row = i + headerIndex + 2;
    const line = dataLines[i].trim();
    if (!line) continue;

    try {
      const cols = parseCSVLine(line);
      const type = cols[2]?.trim().toLowerCase();

      if (
        !type ||
        type === "balance" ||
        type === "credit" ||
        type === "rebate"
      ) {
        skipped++;
        continue;
      }

      if (type !== "buy" && type !== "sell") {
        skipped++;
        continue;
      }

      const trade: ParsedTrade = {
        externalId: cols[0]?.trim(),
        openedAt: parseMT4DateTime(cols[1]?.trim()),
        direction: type === "buy" ? "long" : "short",
        lotSize: parseFloat(cols[3]?.trim()),
        symbol: normalizeSymbol(cols[4]?.trim()),
        entryPrice: parseFloat(cols[5]?.trim()),
        stopLoss: cols[6]?.trim()
          ? parseFloat(cols[6].trim()) || undefined
          : undefined,
        takeProfit: cols[7]?.trim()
          ? parseFloat(cols[7].trim()) || undefined
          : undefined,
        closedAt: parseMT4DateTime(cols[8]?.trim()),
        exitPrice: parseFloat(cols[9]?.trim()),
        commission: parseFloat(cols[10]?.trim()) || 0,
        swap: parseFloat(cols[12]?.trim()) || 0,
        profitLoss: parseFloat(cols[13]?.trim()) || 0,
      };

      if (!trade.symbol || !trade.entryPrice || !trade.exitPrice) {
        errors.push({ row, message: "Missing required fields" });
        continue;
      }

      trades.push(trade);
    } catch (e) {
      errors.push({
        row,
        message: `Parse error: ${e instanceof Error ? e.message : "Unknown"}`,
      });
    }
  }

  return { trades, errors, skipped };
}

function parseMT4DateTime(dateStr: string): Date {
  if (!dateStr) throw new Error("Empty date string");
  const normalized = dateStr.replace(/\./g, "-");
  const date = new Date(normalized + (normalized.includes("Z") ? "" : " UTC"));
  if (isNaN(date.getTime())) throw new Error(`Invalid date: ${dateStr}`);
  return date;
}

function parseCSVLine(line: string): string[] {
  const result: string[] = [];
  let current = "";
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const char = line[i];
    if (char === '"') {
      inQuotes = !inQuotes;
    } else if (char === "," && !inQuotes) {
      result.push(current);
      current = "";
    } else {
      current += char;
    }
  }
  result.push(current);
  return result;
}
