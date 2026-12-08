import type { Session } from "electron";
import { GEN_UI_SCHEME } from "@pi-desktop/shared";

const GEN_UI_PREFIX = `${GEN_UI_SCHEME}:`;

/**
 * Visualization frames (ADR gen-ui-inline-visualization) run model-written
 * code in this same session. They get no permission at all — not even the
 * ones this handler otherwise leaves to the platform default. The frame is
 * sandboxed without `allow-same-origin`, so its origin may read as "null";
 * the frame URL still carries the scheme, so both are checked.
 */
export function isGenUiPermissionRequester(...urls: ReadonlyArray<string | undefined>): boolean {
  return urls.some((url) => typeof url === "string" && url.toLowerCase().startsWith(GEN_UI_PREFIX));
}

/**
 * Installs the session's permission policy.
 *
 * Capturing microphone audio from the renderer is not a supported path: local
 * dictation records in Main, so every `media` request is refused rather than
 * silently granted by the platform default.
 */
export function installMicrophonePermissionHandlers(input: { targetSession: Session }): void {
  input.targetSession.setPermissionRequestHandler((_contents, permission, callback, details) => {
    if (isGenUiPermissionRequester(details.requestingUrl)) {
      callback(false);
      return;
    }
    // Installing a handler replaces the platform default for every permission on
    // the session, and this session also carries the main renderer. Keep the
    // microphone policy to `media` so unrelated web APIs keep working: denying
    // the rest silently broke the app's own copy buttons, which need
    // `clipboard-sanitized-write`.
    callback(permission !== "media");
  });

  input.targetSession.setPermissionCheckHandler((_contents, permission, requestingOrigin, details) => {
    if (isGenUiPermissionRequester(requestingOrigin, details.requestingUrl)) return false;
    // Same scope rule as the request handler above.
    return permission !== "media";
  });
}
