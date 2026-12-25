import type { Locale } from "./core";
import type { FilmStatus } from "./video";

export type GiftFilm = Pick<FilmStatus, "duration" | "screenplay" | "music"> & { expires: number };
export type GiftBook = { title: string; pages: { number: number; text: string; dialogue: string }[] };
export type GiftContents = { locale: Locale; message: string; books: GiftBook[]; film?: GiftFilm };
export type GiftState = {
  message: string; includesFilm?: boolean; token?: string; expires?: number; filmUntil?: number; book: boolean;
};

export function deliverable(order: { status: string; paid_at: string | null; is_admin_test: boolean }, verifiedTest: boolean) {
  return order.status === "completed" && (order.is_admin_test ? verifiedTest : !!order.paid_at);
}

export function giftFile(project: string, item: { id: string; pages: number; pdf_path: string | null }, page?: number) {
  if (!Number.isInteger(item.pages) || item.pages < 1 || item.pages > 24) return;
  const prefix = project + "/comics/" + item.id + "/";
  if (item.pdf_path !== prefix + "comic.pdf") return;
  if (page === undefined) return item.pdf_path;
  if (Number.isInteger(page) && page > 0 && page <= item.pages) return prefix + "page-" + page + ".jpg";
}
