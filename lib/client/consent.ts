export type Consent = "essential" | "analytics" | "marketing";
export function browserConsent(): Consent | undefined {
  if (typeof document === "undefined") return undefined;
  const value = document.cookie.match(/(?:^|;\s*)pawstory_consent=(essential|analytics|marketing)(?:;|$)/)?.[1];
  return value as Consent | undefined;
}
