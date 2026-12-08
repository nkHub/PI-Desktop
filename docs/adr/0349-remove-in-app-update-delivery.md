# ADR 0349: Remove in-app update delivery

- Status: Accepted
- Date: 2026-12-08
- Related: D692, ADR 0022, ADR 0289

## Context

ADR 0022 and ADR 0289 built an update path for a distributed product: Main owns
`electron-updater`, the renderer surfaces a banner and a Settings row, publish
and install are gated on signed feeds, and the release pipeline produces the
feed files the client polls.

This tree is a personal single-user build with no distribution channel. Nobody
else installs it, so no release is ever fetched by the running app; the update
lane had no consumer. Keeping it meant maintaining a second, unexercised code
path across Main, the renderer, the shared package, the settings schema, the
host RPC surface, and the release runbook, and every one of those surfaces had
to be kept honest against feeds nobody read.

## Decision

In-app update delivery is removed.

1. The Main-process updater modules (`updater`, `update-cache`,
   `update-cache-maintenance`, `update-policy`, `update-timeout`) and the
   bundled `resources/app-update.yml` are deleted, along with the
   `electron-updater` dependency. Nothing in the app polls, downloads, stages,
   or installs a release.
2. The renderer surfaces that existed only to report or drive that lane are
   deleted: the update banner, the release-notes dialog, the update-state hook,
   the stored update-preference helper, the Settings → About "Updates" row, the
   sidebar build-chip update dot, and the macOS application-menu "Check for
   Updates" item.
3. The IPC channels `updatesGetState`, `updatesCheck`, `updatesDownload`,
   `updatesInstall`, `updatesOpenReleases`, `updatesDismiss`, and the
   `updatesState` event are gone from the preload contract.
4. The bundled release-notes catalog (`packages/shared/src/changelog*`, its
   loader, its runtime, and the `@pi-desktop/shared/changelog-loader` export) is
   deleted. Release history is the GitHub Releases page, not a shipped string
   catalog.
5. The persisted settings fields `updatePreference`,
   `lastNotifiedUpdateVersion`, and `updateDismissedVersion` are dropped from
   the TypeScript settings model and from the host-core RPC validation.
6. A new build is installed by replacing the application. The release engineer
   still cuts a tag; the upgrade is a manual download and file replacement.

## Consequences

- The application no longer has an update path, so there is nothing to break
  when the feed format, the channel files, or the signing lane change.
- `docs/spec/06-delivery/06-release-runbook.md` no longer carries a
  changelog-catalog step; the surviving release-doc gate checks version
  surfaces, the models.dev catalog, and the README release line only.
- Persisted rows written by an older build may still carry
  `updatePreference`, `lastNotifiedUpdateVersion`, and
  `updateDismissedVersion`. They are ignored rather than rejected: the settings
  write path no longer validates or reads them, so an extra key neither fails a
  write nor migrates anything. No cleanup pass is required, and no user data is
  lost by leaving the keys in place.
- An older build pointed at a newer release cannot upgrade itself, which is
  exactly what this build intends.

### Kept deliberately

- **Signing, notarization, and GitHub Releases publishing are unchanged.** The
  macOS Developer ID / notarytool lane (ADR 0289), the artifact matrix, and the
  upload to the release are still what make a build trustworthy to install by
  hand. electron-builder keeps emitting `latest*.yml` next to each artifact as a
  build output; no client reads them, and dropping them would mean fighting the
  builder for no benefit.
- **Plugin auto-update is untouched.** The marketplace `checkUpdates`,
  `applyUpdates`, and `pluginSetAutoUpdate` flow updates plugins from a plugin
  source. It is a different subject with a different owner, transport, and
  trust boundary, and it never had anything to do with the app binary.
- **The crash reporter stays local.** `crashReporter.start({ uploadToServer:
  false })` was never part of this lane; it keeps writing dumps so a local
  failure stays diagnosable, and it still uploads nothing.
- The internal names `updaterLocale` / `getUpdaterLocale` stay as they are.
  They name "the current locale", not this subsystem, and renaming them would be
  an unrelated refactor of Main state and the plugin services.
