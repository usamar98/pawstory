import type { Locale } from "./core";
import { phrase } from "./messages";

export type ComicPage = { number: number; text: string; dialogue: string };

export function readerLabels(locale: Locale) {
  return {
    reader: phrase(locale, "reader"), closeBook: phrase(locale, "closeBook"),
    page: phrase(locale, "page"), pageText: phrase(locale, "pageText"),
    prevPage: phrase(locale, "prevPage"), nextPage: phrase(locale, "nextPage"),
    downloadPage: phrase(locale, "downloadPage"),
  };
}

export type ReaderLabels = ReturnType<typeof readerLabels>;
export type BookStory = {
  title: string;
  dedication: string;
  labels: ReaderLabels;
  pages: ComicPage[];
};
export type OfflineBook = {
  story: BookStory;
  // The cover is image zero. Story images use the printed page numbers.
  images: string[];
};
