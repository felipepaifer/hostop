import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import {
  summarizePerformancePrompt,
  type Prompt,
  type SummarizePerformanceInput,
} from "@/ai/prompts";

/**
 * Server-only wrapper around the Anthropic SDK.
 *
 * - Reads `ANTHROPIC_API_KEY` from the environment lazily on first use, so the
 *   module never throws at import time (e.g. during `next build`).
 * - Exposes static methods so callers (route handlers, edge functions) can do
 *   `AnthropicService.runPrompt(...)` without instantiating anything.
 * - Returns plain strings — never raw SDK shapes — so callers stay decoupled
 *   from the message/content-block model.
 *
 * Prompt templates live under `src/ai/prompts/`. This service only knows how
 * to *execute* a `Prompt<TInput>`; it never owns the wording.
 */
export class AnthropicService {
  /**
   * Default fallback model when a prompt does not specify one.
   *
   * Pinned to a concrete Sonnet version rather than a `-latest` alias —
   * the floating aliases sometimes 404 against accounts that haven't been
   * granted the alias's underlying snapshot, so an explicit version is
   * more reliable across environments.
   */
  static readonly DEFAULT_MODEL = "claude-sonnet-4-6";

  private static cachedClient: Anthropic | null = null;

  /** True when an API key is configured. Used by callers to decide on fallbacks. */
  static get isEnabled(): boolean {
    return Boolean(process.env.ANTHROPIC_API_KEY);
  }

  /**
   * Lazily construct (and cache) the Anthropic SDK client. Throws if the key is
   * missing — callers should check `isEnabled` first if they want a fallback.
   */
  private static getClient(): Anthropic {
    if (this.cachedClient) return this.cachedClient;
    const apiKey = process.env.ANTHROPIC_API_KEY;
    if (!apiKey) {
      throw new Error(
        "Missing ANTHROPIC_API_KEY. Set it in your environment to use AnthropicService.",
      );
    }
    this.cachedClient = new Anthropic({ apiKey });
    return this.cachedClient;
  }

  /**
   * Generic prompt runner. Pass any `Prompt<TInput>` from `src/ai/prompts/`
   * with its typed input; you get back the joined text content.
   *
   * Optional overrides let callers bump the model or token budget for a one-off
   * call without editing the prompt definition.
   */
  static async runPrompt<TInput>(
    prompt: Prompt<TInput>,
    input: TInput,
    overrides?: { model?: string; maxTokens?: number },
  ): Promise<string> {
    const client = this.getClient();
    const response = await client.messages.create({
      model: overrides?.model ?? prompt.defaultModel ?? this.DEFAULT_MODEL,
      max_tokens: overrides?.maxTokens ?? prompt.defaultMaxTokens ?? 300,
      system: prompt.system,
      messages: [{ role: "user", content: prompt.build(input) }],
    });

    const raw = response.content
      .filter((block): block is Anthropic.TextBlock => block.type === "text")
      .map((block) => block.text)
      .join("\n")
      .trim();

    return prompt.transformOutput ? prompt.transformOutput(raw) : raw;
  }

  /**
   * Domain-specific helper: ask Claude to write a 2-3 sentence summary of a
   * month's hospitality performance using already-computed KPIs.
   *
   * Thin wrapper over `runPrompt` so route handlers don't need to know which
   * prompt object to import.
   */
  static summarizePerformance(input: SummarizePerformanceInput): Promise<string> {
    return this.runPrompt(summarizePerformancePrompt, input);
  }
}
