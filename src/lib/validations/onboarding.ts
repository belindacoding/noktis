import { z } from "zod";

export const preferencesSchema = z.object({
  timezone: z.enum([
    "UTC",
    "America/New_York",
    "America/Chicago",
    "Europe/London",
    "Europe/Berlin",
    "Asia/Tokyo",
    "Asia/Singapore",
    "Australia/Sydney",
  ]),
  baseCurrency: z.enum([
    "USD",
    "EUR",
    "GBP",
    "JPY",
    "AUD",
    "CAD",
    "CHF",
    "NZD",
  ]),
});

export type PreferencesInput = z.infer<typeof preferencesSchema>;
