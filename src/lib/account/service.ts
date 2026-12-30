/**
 * The sign-in services beside the email link (account-band-top). Each shows or
 * hides by itself: false here takes its button, its line in the small print
 * and its words on the privacy page away together. Rob, 2026-12-27: Google,
 * Apple and email. Apple waits, false, until its provider is on in the hosted
 * project: a button for a provider that is off only fails (account-signin-apple).
 */
export type Provider = "google" | "apple";

const SHOWN: Record<Provider, boolean> = { google: true, apple: false };

export const SERVICE_NAME: Record<Provider, string> = {
  google: "Google",
  apple: "Apple",
};

/** The services a reader can use, in the order their buttons stand. */
export function shownServices(
  shown: Record<Provider, boolean> = SHOWN,
): Provider[] {
  return (["google", "apple"] as const).filter((p) => shown[p]);
}

/** "Google", "Google or Apple", "an email link, Google or Apple". */
export function orList(names: string[]): string {
  return names.length < 2
    ? (names[0] ?? "")
    : `${names.slice(0, -1).join(", ")} or ${names.at(-1)}`;
}

/**
 * The one way an account signs in, or nothing. Supabase's
 * `app_metadata.provider` is the first service the account used, not this
 * session's, so an account that has linked Google and Apple (one email) names
 * neither rather than the wrong one.
 */
export function onlyService(meta: {
  provider?: string;
  providers?: string[];
}): string | undefined {
  const all = meta.providers ?? (meta.provider ? [meta.provider] : []);
  return all.length === 1 ? all[0] : undefined;
}
