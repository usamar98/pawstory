import "server-only";
import { createHash } from "node:crypto";
import { z } from "zod";
import { type ArtQuality, GenerationError } from "./config";
import { type FalUsage, falUsageSchema, type QueueReceipt } from "./schemas";

import { openFalMedia, readFalResult, submitFal } from "./fal";
export { referenceLinkSeconds } from "./fal";

type IllustrationInput = {
  prompt: string;
  referenceUrls: string[];
  quality: ArtQuality;
  aspectRatio: "3:4" | "4:3" | "16:9" | "9:16";
  sceneKey: string;
  simplePreview?: boolean;
};

type ImageResult = { status: "waiting" } | { status: "complete"; bytes: Buffer; usage?: FalUsage } | { status: "failed"; canRetry: boolean };

export interface IllustrationProvider {
  submit(input: IllustrationInput): Promise<QueueReceipt>;
  retrieve(receipt: QueueReceipt): Promise<ImageResult>;
}

const outputSchema = z.object({ images: z.array(z.object({ url: z.string().url() })).min(1), usage: z.unknown().optional() });

function endpoint(quality: ArtQuality) {
  const model = (quality === "preview" ? process.env.FAL_PREVIEW_MODEL : process.env.FAL_IMAGE_MODEL)?.trim();
  if (!model || !/^[a-z0-9_-]+\/[a-z0-9_.-]+(?:\/[a-z0-9_-]+)*$/i.test(model)) {
    throw new GenerationError("generation_configuration", false);
  }
  return model;
}

export const imageProvider: IllustrationProvider = {
  async submit(input) {
    const model = endpoint(input.quality);
    if (!input.referenceUrls.length) throw new GenerationError("pet_reference_missing", false);
    const payload = {
      prompt: input.prompt,
      image_urls: input.referenceUrls,
      num_images: 1,
      aspect_ratio: input.aspectRatio,
      resolution: input.quality === "premium" ? "2K" : "1K",
      output_format: "jpeg",
      ...(input.quality === "preview" && input.simplePreview && model === "google/nano-banana-2.1/edit" &&
        { thinking_level: "minimal" }),
      // Seed helps reproduce a scene on compatible models; references carry identity.
      ...((model === "fal-ai/nano-banana-2/edit" || model === "google/nano-banana-2.1/edit") && {
        seed: createHash("sha256").update(input.sceneKey).digest().readUInt32BE(0) & 0x7fff_ffff,
      }),
    };
    return submitFal(model, payload, input.quality === "preview");
  },
  async retrieve(receipt) {
    const result = await readFalResult(receipt);
    if (result.state === "failed") return { status: "failed", canRetry: result.canRetry };
    if (result.state !== "complete") return { status: "waiting" };
    const { images, usage } = outputSchema.parse(result.output);
    const stream = await openFalMedia(images[0].url, "image");
    const bytes = Buffer.from(await new Response(stream).arrayBuffer());
    return { status: "complete", bytes, usage: falUsageSchema.safeParse(usage).data };
  },
};
