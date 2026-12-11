export const ADMIN_MFA_MAX_AGE_SECONDS = 43200;

export function isAdminMfaAssuranceSatisfied(
  claims: { aal?: unknown; amr?: unknown } | null | undefined,
  nowSeconds = Math.floor(Date.now() / 1000),
): boolean {
  if (claims?.aal !== "aal2" || !Array.isArray(claims.amr)) {
    return false;
  }

  return claims.amr.some((entry: unknown) => {
    if (
      !entry ||
      typeof entry !== "object" ||
      !("method" in entry) ||
      entry.method !== "totp" ||
      !("timestamp" in entry)
    ) {
      return false;
    }

    const { timestamp } = entry;
    return (
      typeof timestamp === "number" &&
      Number.isSafeInteger(timestamp) &&
      timestamp > 0 &&
      timestamp <= nowSeconds &&
      nowSeconds - timestamp <= ADMIN_MFA_MAX_AGE_SECONDS
    );
  });
}
