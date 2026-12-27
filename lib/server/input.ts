import "server-only";
import sharp from "sharp";
import { z } from "zod";
import { bookOffers, locales, petLimits, storedThemes, styles, themes, tiers, traits } from "@/lib/core";
import { petSizes, petBuilds, petTails, curls, validLook } from "@/lib/pet-look";
import { maxExtraFilms } from "@/lib/movie-extras";
import { additionalFilms, findFilm, films, fitsPet } from "@/lib/occasion-films";
import { maxComicPhotos, maxComicUploadBytes } from "@/lib/photo-limits";
import { adventures, storedAdventures, isActiveAdventure, baseTheme, occasions, recipients, narrators, promptLimit, validProfile, validStory } from "@/lib/movie";
import { motionLimit, motionText, supportedFilms, videoMotions, videoMusic, videoRatios } from "@/lib/video";
import { RequestError } from "./security";

const text = (length: number) => z.string().trim().max(length).optional();
const petSchema = z.object({
  name: z.string().trim().min(1).max(35),
  species: z.enum(["cat", "dog"]),
  owner: text(35), toy: text(60), breed: text(55), gender: text(40), age: text(30),
  traits: z.array(z.enum(traits)).max(5),
  activity: text(100), food: text(70), habits: text(240), memory: text(300),
  photoCount: z.int().min(1).max(maxComicPhotos),
});

const detail = (max: number) => z.string().trim().max(max).regex(/^[^\p{Cc}<>]*$/u);
const gift = z.strictObject({
  recipient: z.enum(recipients), occasion: z.enum(occasions), message: detail(200).default(""),
}).optional();
const concept = z.enum(films.map(f => f.id));
export const extrasSchema = z.strictObject({
  photos: z.boolean(), comic: z.boolean().optional(), films: z.array(concept).max(maxExtraFilms)
    .refine(ids => new Set(ids).size === ids.length && ids.every(id => additionalFilms.some(f => f.id === id))),
});
const storedMovieChoiceSchema = z.strictObject({
  voice: z.enum(narrators), subtitles: z.boolean(),
  profile: z.strictObject({
    look: z.strictObject({
      size: z.enum(petSizes).optional(), build: z.enum(petBuilds).optional(),
      tail: z.enum([...petTails.dog, "fluffy"]).optional(), curl: z.enum(curls).optional(),
    }).optional(),
    gift, concept: concept.optional(), gender: z.enum(["boy", "girl"]).optional(),
    breed: detail(60).optional(), birthDate: z.iso.date().refine(date => date >= "1900-01-01" && date <= new Date().toISOString().slice(0, 10)).optional(),
    companions: z.array(z.strictObject({
      name: detail(35).refine(Boolean), species: z.enum(["cat", "dog"]), personality: detail(100).default(""),
    })).min(1).max(petLimits.premium - 1).optional(),
    locale: z.enum(locales), species: z.enum(["dog", "cat"]), name: detail(35),
    adventure: z.enum(storedAdventures).default("original"), style: z.enum([...styles, "realistic"]),
    personality: detail(100).default(""), toy: detail(60).default(""), owner: detail(35).default(""),
    memory: detail(200).default(""), idea: detail(promptLimit).default(""),
  }).refine(validProfile).refine(p => validLook(p.species, p.look)).refine(p => {
    const film = findFilm(p.concept);
    return !p.concept || (film && film.adventure === p.adventure && fitsPet(film, p.species));
  }).optional(),
});
export const movieChoiceSchema = storedMovieChoiceSchema.refine(v => !v.profile || isActiveAdventure(v.profile.adventure));
const projectFields = z.object({
  gift,
  adventure: z.enum(adventures).optional(), idea: detail(promptLimit).optional(),
  locale: z.enum(locales), theme: z.enum(themes), style: z.enum(styles),
  pets: z.array(petSchema).min(1).max(petLimits.premium).refine((pets) => pets.reduce((count, pet) => count + pet.photoCount, 0) <= maxComicPhotos),
  dedication: text(200),
});
export const projectSchema = projectFields.refine(({ adventure, theme, idea }) =>
  (!adventure || baseTheme(adventure) === theme) && validStory(adventure ?? theme, idea));
export const storedProjectSchema = projectFields.extend({
  theme:z.enum(storedThemes), adventure:z.enum(storedAdventures).optional(),
  movieComic:z.object({ title:z.string().min(1).max(100), premise:text(500), appearance:text(500) }).optional(),
});
export const storedFilmChoiceSchema = z.strictObject({
  id: z.uuid().toLowerCase(), permission: z.literal(true), duration: z.enum(supportedFilms), ratio: z.enum(videoRatios),
  extras: extrasSchema.optional(), story: storedMovieChoiceSchema.optional(), motion: z.enum(videoMotions), customMotion: z.string().max(motionLimit).optional(),
  pet: z.int().min(0).max(1), music: z.enum(videoMusic),
}).refine(value => !value.story || value.motion === "tilt")
  .refine(value => value.motion === "custom" ? !!motionText(value.customMotion ?? "") : value.customMotion === undefined);
export const filmChoiceSchema = storedFilmChoiceSchema.safeExtend({ story: movieChoiceSchema.optional() });

export const checkoutSchema = z.strictObject({
  offer: z.enum(bookOffers), video: filmChoiceSchema.refine(v => !v.story?.profile && !v.extras).optional(),
  projectId: z.uuid().toLowerCase(), tier: z.enum(tiers), email: z.email().max(254).transform((email) => email.toLowerCase()),
  consent: z.literal(true), dedication: text(200),
});
export const adminComicSchema = checkoutSchema.pick({ projectId: true, tier: true, dedication: true, video: true }).extend({ offer: z.enum(bookOffers).optional() }).strict();
const videoOrderFields = z.strictObject({
  tier: z.literal("short").default("short"),
  offer: z.literal("video"), species: z.enum(["cat", "dog"]), locale: z.enum(locales), video: filmChoiceSchema,
});
function validMovieOrder({ video, locale, species }: z.infer<typeof videoOrderFields>) {
  const profile = video.story?.profile;
  return video.duration === "30" && video.pet === 0 && !!profile && !profile.companions &&
    profile.locale === locale && profile.species === species &&
    !video.extras?.films.some(id => id === profile.concept);
}
export const videoCheckoutSchema = videoOrderFields.extend(checkoutSchema.pick({ email:true, consent:true }).shape)
  .refine(validMovieOrder);
export const adminMovieComicSchema = videoOrderFields.refine(validMovieOrder).refine(({ video }) => !!video.extras?.comic);

export const recoverySchema = z.object({ locale: z.enum(locales), email: z.email().max(254).transform((email) => email.toLowerCase()) });
export const attributionSchema = z.object({
  landing: z.string().regex(/^\/[a-z0-9/-]{0,190}$/i).optional(),
  utm_source: text(70), utm_medium: text(70), utm_campaign: text(75), utm_content: text(75), creative: text(75),
  referral: z.string().regex(/^[A-Za-z0-9_-]{20,45}$/).optional(),
  country: z.string().regex(/^[A-Z]{2}$/).optional(),
});
export type Attribution = z.infer<typeof attributionSchema>;

const acceptedMimes = new Set(["image/jpeg", "image/png", "image/webp"]);
const acceptedFormats = new Set(["jpeg", "png", "webp"]);
export const maxPhotoBytes = 1_200_000;
export const maxSubmitBytes = maxComicUploadBytes;

export async function parseUpload(request: Request, limit = maxSubmitBytes) {
  const type = request.headers.get("content-type") || "";
  if (!type.startsWith("multipart/form-data")) throw new RequestError("invalid", 400);
  if (Number(request.headers.get("content-length")) > limit) throw new RequestError("photoInvalid", 413);
  const stream = request.body?.getReader();
  if (!stream) throw new RequestError("invalid", 400);
  const chunks: Buffer[] = [];
  let size = 0;
  for (;;) {
    const { done, value } = await stream.read();
    if (done) break;
    size += value.length;
    if (size > limit) {
      await stream.cancel();
      throw new RequestError("photoInvalid", 413);
    }
    chunks.push(Buffer.from(value));
  }
  try {
    return await new Response(Buffer.concat(chunks), { headers: { "Content-Type": type } }).formData();
  } catch {
    throw new RequestError("invalid", 400);
  }
}

export async function normalizePhoto(file: File, edge = 1200): Promise<Buffer> {
  if (!acceptedMimes.has(file.type) || file.size < 16 || file.size > maxPhotoBytes) {
    throw new RequestError("photoInvalid", 422);
  }
  try {
    const pipeline = sharp(Buffer.from(await file.arrayBuffer()), { failOn: "warning", limitInputPixels: 20_000_000 });
    const meta = await pipeline.metadata();
    if (!meta.format || !acceptedFormats.has(meta.format) || (meta.pages ?? 1) > 1
      || (meta.width ?? 0) < 128 || (meta.height ?? 0) < 128) throw new Error("Invalid reference image");
    return await pipeline.rotate().resize(edge, edge, { fit: "inside", withoutEnlargement: true })
      .flatten({ background: "#fff9ef" }).jpeg({ quality: 84, mozjpeg: true }).toBuffer();
  } catch {
    throw new RequestError("photoInvalid", 422);
  }
}
