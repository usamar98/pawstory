// Candidate photos stay in the browser. Only selected JPEGs enter the preview request.
export const maxCandidates = 10;
export const maxComicPhotos = 5;
export const maxComicUploadBytes = 3_700_000;
export const comicJpegBytes = Math.floor((maxComicUploadBytes - 200_000) / maxComicPhotos);
