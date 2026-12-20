/**
 * The one way an account signs in, or nothing (account-signin-facebook).
 * Supabase's `app_metadata.provider` is the first service the account used,
 * not this session's, so an account that has linked Google and Facebook
 * (one email) names neither rather than the wrong one.
 */
export function onlyService(meta: {
  provider?: string;
  providers?: string[];
}): string | undefined {
  const all = meta.providers ?? (meta.provider ? [meta.provider] : []);
  return all.length === 1 ? all[0] : undefined;
}
