import type { SessionCapabilities, SessionSummary } from "@pi-desktop/shared";

/** Missing capabilities preserve local behavior. */
export function sessionAllows(
  session: Pick<SessionSummary, "capabilities"> | undefined,
  capability: keyof SessionCapabilities,
): boolean {
  return session?.capabilities?.[capability] !== false;
}
