export type ArtQuality = "preview" | "standard" | "premium";

export class GenerationError extends Error {
  constructor(
    readonly code: string,
    readonly retryable: boolean,
    readonly submissionUncertain = false,
  ) {
    super(code);
    this.name = "GenerationError";
  }
}

function estimate(value: string | undefined, fallback: number) {
  const cost = value?.trim() ? Number(value) : fallback;
  if (!Number.isFinite(cost) || cost <= 0 || cost > 1_000) {
    throw new GenerationError("generation_configuration", false);
  }
  return cost;
}

function wholeCents(value: string | undefined, fallback: number) {
  const cost = estimate(value, fallback);
  if (!Number.isInteger(cost) || cost > 500) throw new GenerationError("generation_configuration", false);
  return cost;
}

export function imageEstimateCents(quality: ArtQuality) {
  const [value, fallback] = {
    preview: [process.env.FAL_PREVIEW_ESTIMATED_CENTS, 7],
    standard: [process.env.FAL_STANDARD_ESTIMATED_CENTS, 7],
    premium: [process.env.FAL_PREMIUM_ESTIMATED_CENTS, 10],
  }[quality] as [string | undefined, number];
  return wholeCents(value, fallback);
}

export function llmEstimateCents(kind: "preview" | "comic") {
  return kind === "preview"
    ? wholeCents(process.env.LLM_PREVIEW_ESTIMATED_CENTS, 3)
    : wholeCents(process.env.LLM_STORY_ESTIMATED_CENTS, 4);
}

export function openAiUsageCents(inputTokens: number, outputTokens: number) {
  const inputPrice = estimate(process.env.OPENAI_INPUT_USD_PER_MTOK, 0.75);
  const outputPrice = estimate(process.env.OPENAI_OUTPUT_USD_PER_MTOK, 4.5);
  // Attributing all input at the configured input rate is conservative for cached tokens.
  return Math.ceil((inputTokens * inputPrice + outputTokens * outputPrice) / 10_000);
}
