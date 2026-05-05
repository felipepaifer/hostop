/**
 * Shape every prompt file in `src/ai/prompts/` exports.
 *
 * Defining the shape once means `ai/services` (e.g. AnthropicService) can accept
 * `Prompt<TInput>` generically and stay decoupled from any specific prompt.
 *
 * Convention:
 *   - `id`               stable identifier, useful for logging / A-B / analytics.
 *   - `system`           system prompt; describes the assistant's role.
 *   - `defaultModel`     recommended model for this prompt (callers may override).
 *   - `defaultMaxTokens` sane upper bound for the expected response length.
 *   - `build(input)`     pure function that turns typed input into the user message.
 *   - `transformOutput`  optional deterministic post-processor applied to the
 *                        model's text response. Useful when the model can't be
 *                        trusted to follow style instructions (e.g. stripping
 *                        em-dashes the model emits despite being told not to).
 *
 * Prompts are PURE: no side effects, no env reads, no SDK imports. They are
 * safe to unit test and to reuse from any service (Anthropic, OpenAI, etc.).
 */
export interface Prompt<TInput> {
  readonly id: string;
  readonly system: string;
  readonly defaultModel?: string;
  readonly defaultMaxTokens?: number;
  build(input: TInput): string;
  transformOutput?(text: string): string;
}
