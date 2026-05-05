import type { Prompt } from "./types";

/**
 * Inputs for the "summarize this period's performance" prompt.
 * Numbers are pre-formatted by the caller so the prompt stays presentation-agnostic
 * (locale, currency, percent precision are all decided upstream).
 */
export interface SummarizePerformanceInput {
  /**
   * Display label for the period being summarized. Can be any human-readable
   * range, e.g. "April 2026", "Dec 1, 2025 to Apr 28, 2026", or
   * "the last 7 days". The model echoes this label, so the wording the
   * caller passes is what the user will see.
   */
  periodLabel: string;
  /** Already-formatted currency string, e.g. "$12,450". */
  totalRevenueFormatted: string;
  /** Raw count of non-cancelled reservations in the period. */
  totalReservations: number;
  /** Already-formatted percent, e.g. "62.4%". */
  occupancyFormatted: string;
  /** Already-formatted currency string for ADR. */
  adrFormatted: string;
  /** Number of active units. */
  activeUnits: number;
}

/**
 * Deterministic post-processor that strips dash characters from the model's
 * response. Models default to em-dashes ("—") and en-dashes ("–") in prose
 * and frequently ignore prompt-level instructions to avoid them, so we scrub
 * the output as a guarantee.
 *
 * Strategy:
 *   - em-dash ("—") and en-dash ("–"): replaced with comma + space, since they
 *     are almost always used as parenthetical/clausal separators in prose.
 *   - double-hyphen ascii em-dash ("--"): same treatment.
 *   - regular ascii hyphen ("-") is intentionally left alone so hyphenated
 *     compound words (e.g. "short-term", "data-driven") stay intact.
 *   - collapses any double spaces / stray ", ," that the substitution can
 *     produce, then trims.
 */
function stripDashes(text: string): string {
  return text
    .replace(/\s*[\u2014\u2013]\s*/g, ", ")
    .replace(/\s+--\s+/g, ", ")
    .replace(/\s{2,}/g, " ")
    .replace(/,\s*,/g, ",")
    .replace(/\s+([.,;:!?])/g, "$1")
    .trim();
}

export const summarizePerformancePrompt: Prompt<SummarizePerformanceInput> = {
  id: "summarize_performance.v1",

  defaultModel: "claude-sonnet-4-6",

  defaultMaxTokens: 300,

  system:
    "You are a concise, data-driven hospitality operations analyst. " +
    "Speak in plain English, focus on what matters to a portfolio operator, " +
    "and never invent numbers that were not provided. " +
    "Style rules: do NOT use em-dashes, en-dashes, or any dash characters " +
    "as punctuation. Use commas, semicolons, colons, parentheses, or two " +
    "shorter sentences instead. Hyphens inside compound words (for example " +
    '"short-term") are fine. Never use the characters "\u2014" or "\u2013".',

  build(input) {
    return [
      `Write a 2 to 3 sentence, plain-English summary of how this short-term`,
      `rental business performed across the selected period: ${input.periodLabel}.`,
      `Speak about the period as a whole; do not single out a specific month`,
      `unless the period IS a single month. Focus on revenue, occupancy, and`,
      `ADR; mention notable upside or risks.`,
      `Be concise and concrete. Do not repeat the numbers verbatim.`,
      `Do not use em-dashes or en-dashes anywhere in your response.`,
      ``,
      `Period: ${input.periodLabel}`,
      `Numbers (aggregated across the entire period):`,
      `Total revenue: ${input.totalRevenueFormatted}`,
      `Reservations: ${input.totalReservations}`,
      `Occupancy: ${input.occupancyFormatted}`,
      `ADR: ${input.adrFormatted}`,
      `Active units: ${input.activeUnits}`,
    ].join("\n");
  },

  transformOutput: stripDashes,
};
