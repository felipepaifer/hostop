/**
 * Barrel for `src/ai/prompts`.
 *
 * Add a new prompt by creating `<myPrompt>.ts` next to this file, exporting an
 * object that satisfies `Prompt<TInput>`, and re-exporting it from here.
 */
export type { Prompt } from "./types";
export {
  summarizePerformancePrompt,
  type SummarizePerformanceInput,
} from "./summarizePerformance";
