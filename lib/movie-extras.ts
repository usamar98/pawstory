import { usdPrices } from "./core";
import type { ConceptId } from "./occasion-films";

export type MovieExtras = { photos: boolean; comic?: boolean; films: ConceptId[] };
export const movieComicCents = 2900;
export const photoPackSize = 6;
export const photoPackCents = 1000;
export const additionalFilmCents = 2450;
export const maxExtraFilms = 3;
export function movieTotal(extras?: MovieExtras) {
  return usdPrices.video + (extras?.photos ? photoPackCents : 0) +
    (extras?.comic ? movieComicCents : 0) + (extras?.films.length ?? 0) * additionalFilmCents;
}
