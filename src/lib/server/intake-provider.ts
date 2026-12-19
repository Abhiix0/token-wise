import { z } from "zod";
import { intakeInstructions, providerOutputSchema } from "./intake-prompt";

export const extractionModel = "openai/gpt-oss-20b";
export const maxInputTokens = 131_072;
export const maxCompletionTokens = 2048;
export function chargeMicros(input: number, output: number) {
  return Math.ceil((17 * input + 36 * output) / 100);
}
export const reservationMicros = chargeMicros(maxInputTokens, maxCompletionTokens);

const usageSchema = z.object({
  prompt_tokens: z.number().int().nonnegative().max(maxInputTokens),
  completion_tokens: z.number().int().nonnegative().max(maxCompletionTokens),
  total_tokens: z.number().int().nonnegative(),
}).refine((usage) => usage.total_tokens === usage.prompt_tokens + usage.completion_tokens);
const replySchema = z.object({
  model: z.literal(extractionModel), usage: z.unknown().optional(),
  choices: z.array(z.object({
    finish_reason: z.string(),
    message: z.object({ content: z.string().nullable(), refusal: z.string().nullable().optional() }),
  })).length(1),
});

export type ExtractionProvider = (description: string) => Promise<{ content: string | null; chargeMicros: number | null }>;
export class ProviderFailure extends Error {
  constructor(readonly code: "provider-timeout" | "provider-failure" | "provider-output") { super(code); }
}

export function groqProvider(key: string, send = fetch, timeout = 15_000): ExtractionProvider {
  return async (description) => {
    const signal = AbortSignal.timeout(timeout);
    try {
      const response = await send("https://api.groq.com/openai/v1/chat/completions", {
        method: "POST", redirect: "error", signal, cache: "no-store",
        headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
        body: JSON.stringify({
          model: extractionModel, max_completion_tokens: maxCompletionTokens, reasoning_effort: "low", stream: false,
          messages: [{ role: "system", content: intakeInstructions }, { role: "user", content: description }],
          response_format: { type: "json_schema", json_schema: { name: "workload_drafts", strict: true, schema: providerOutputSchema } },
        }),
      });
      if (!response.ok) throw new ProviderFailure("provider-failure");
      const reply = replySchema.safeParse(await response.json().catch(() => null));
      if (signal.aborted) throw new ProviderFailure("provider-timeout");
      if (!reply.success) throw new ProviderFailure("provider-output");
      const choice = reply.data.choices[0];
      const usage = usageSchema.safeParse(reply.data.usage);
      return {
        content: choice.finish_reason === "stop" && !choice.message.refusal ? choice.message.content : null,
        chargeMicros: usage.success ? chargeMicros(usage.data.prompt_tokens, usage.data.completion_tokens) : null,
      };
    } catch (error) {
      if (error instanceof ProviderFailure) throw error;
      throw new ProviderFailure(signal.aborted ? "provider-timeout" : "provider-failure");
    }
  };
}
