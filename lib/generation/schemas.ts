import { plans } from "@/lib/core";
import { z } from "zod";

const characterSchema = z.object({
  petNumber: z.number().int(),
  furAndMarkings: z.string(),
  eyes: z.string(),
  ears: z.string(),
  build: z.string(),
  distinctiveFeatures: z.string(),
  comicWardrobe: z.string(),
});

export const characterListSchema = z.array(characterSchema).min(1).max(plans.premium.maxPets);

export const previewSchema = z.object({
  characters: characterListSchema,
  title: z.string().min(1).max(100),
  intro: z.string().min(1).max(480),
  coverScene: z.string().min(1).max(850),
});

export const panelSchema = z.object({
  scene: z.string().min(1).max(850),
  text: z.string().min(1).max(230),
  dialogue: z.string().max(125),
});

export const storySchema = z.object({
  title: z.string().min(1).max(100),
  subtitle: z.string().max(120),
  summary: z.string().min(1).max(480),
  tone: z.string().min(1).max(160),
  ending: z.string().min(1).max(480),
  dedication: z.string().max(240),
  coverScene: z.string().min(1).max(850),
  characters: characterListSchema,
  pages: z.array(panelSchema).min(1).max(plans.premium.pages),
});

export const queueReceiptSchema = z.object({
  request_id: z.string().uuid(),
  status_url: z.string().url(),
  response_url: z.string().url(),
});

export const previewReferenceSchema = z.object({
  characters: characterListSchema,
  art_path: z.string().min(1),
});

export const falUsageSchema = z.object({
  input_tokens: z.number().int().nonnegative(),
  output_text_tokens: z.number().int().nonnegative(),
  output_image_tokens: z.number().int().nonnegative(),
  cost: z.number().nonnegative(),
});

const illustrationSchema = z.object({
  receipt: queueReceiptSchema.optional(),
  requestIds: z.array(z.string().uuid()).optional(),
  reservedCents: z.number().int().nonnegative().optional(),
  providerUsage: falUsageSchema.optional(),
  tried: z.number().int().nonnegative(),
  submissionPending: z.boolean().optional(),
  artPath: z.string().optional(),
  pagePath: z.string().optional(),
});

export const stateSchema = z.object({
  preview: previewSchema.optional(),
  story: storySchema.optional(),
  llmPending: z.boolean().optional(),
  llmUsage: z.object({
    responseId: z.string(),
    model: z.string(),
    inputTokens: z.number().int().nonnegative(),
    outputTokens: z.number().int().nonnegative(),
  }).optional(),
  spendOverageCents: z.number().int().nonnegative().optional(),
  illustrations: z.record(z.string(), illustrationSchema).default({}),
  exports: z.object({ pdf: z.string().optional(), square: z.string().optional(), story: z.string().optional() }).optional(),
});

export type Character = z.infer<typeof characterSchema>;
export type Panel = z.infer<typeof panelSchema>;
export type PreviewSpec = z.infer<typeof previewSchema>;
export type StorySpec = z.infer<typeof storySchema>;
export type QueueReceipt = z.infer<typeof queueReceiptSchema>;
export type GenerationState = z.infer<typeof stateSchema>;
export type FalUsage = z.infer<typeof falUsageSchema>;
