# ADR 0350: Remove cloud config sync

- Status: Accepted
- Date: 2026-12-09
- Related: D693, ADR 0300, ADR 0301, ADR 0303, ADR 0349

## Context

ADR 0300 and the S3-only decision built a portable configuration lane for a
product used on several machines: a Settings → Cloud sync destination
synchronised app settings, skill packages, modes, and instruction files through
a user-supplied WebDAV/S3 vault with its own encryption, device mapping,
approval, and revision-history flow.

This tree is a personal single-user build. There is no second device to
converge with, no vault anyone configured, and no remaining consumer of the
lane. Keeping it meant maintaining an encryption format, an AWS SigV4
transport, a three-way merge, a digest-bound approval gate, a scheduler, a
thirteen-method RPC surface, thirteen IPC channels with two events, a Settings
destination with five components, and a nine-locale string block — all of it
unexercised.

## Decision

Cloud config sync is removed.

1. The Rust module `crates/host-core/src/config_sync/` (20 files) and
   `crates/host-core/src/rpc/config_sync_rpc.rs` are deleted, together with its
   wiring: `mod config_sync;` in `main.rs`, `config_sync_lock` and
   `config_sync_in_progress` in `state.rs`, and — in `rpc/mod.rs` — the
   30-second `config_sync_scheduler` spawn and its abort, the `configSync.`
   dispatch branch, `config_sync_rpc_err`, and the `request_budget_ms`
   exception for `configSync.syncNow`.
2. The Electron Main IPC module `ipc/config-sync-ipc.ts`, its registration in
   `ipc/register.ts`, and the `configSync.changed` / `configSync.progress`
   forwarding in `runtime/host.ts` are deleted.
3. The Settings destination `sync` is gone: the five components
   (`ConfigSyncPage`, `ConfigSyncVaultSettings`, `ConfigSyncConnectionFields`,
   `ConfigSyncScopeFields`, `ConfigSyncError`), the four renderer helpers
   (`config-sync-preferences`, `-form`, `-progress`, `-error`), and the
   destination's entries in the `SettingsPage` icon map, the
   `SettingsDestinationContent` render switch, `SettingsTabId` in
   `lib/settings-search.ts`, and `SETTINGS_NAV`.
4. The shared contracts are gone: `packages/shared/src/types/config-sync.ts`
   and its barrel export, the thirteen `configSync*` invoke channels and the
   `configSyncChanged` / `configSyncProgress` event channels in
   `protocol.ts`, and the matching methods and `onConfigSyncChanged` /
   `onConfigSyncProgress` listeners in `apps/desktop/src/lib/api.ts`.
5. The `configSync` i18n block and the `settings.nav.sync` label are removed
   from all nine shipped locales.
6. The tests and the harness that existed only for this lane are removed:
   the seven `apps/desktop/test/config-sync-*.test.mjs` files,
   `scripts/e2e-config-sync-multidevice.mjs`, and the root
   `test:e2e:config-sync` script entry.
7. A skill package is still a skill package. A directory-shaped skill is
   imported, scanned, moved, and deleted as before, with its `SKILL.md` as the
   document the catalog reads; only synchronising its sibling resource files
   across a vault is gone. The sibling-resource surface existed solely to serve
   config sync, so it is removed as an orphan rather than kept unused:
   `user_skills/package_sync.rs`, `user_skills/package_tests.rs`,
   `UserSkillRegistry::package_files`, `UserSkillRegistry::write_package_files`,
   the private helpers `package_root` / `package_relative_path` /
   `collect_package_files` / `package_destination` / `ensure_no_symlink_path`,
   and the constants `MAX_SKILL_RESOURCE_BYTES`, `MAX_SKILL_PACKAGE_FILES`, and
   `MAX_SKILL_PACKAGE_BYTES`.

## Consequences

- A configuration file written by the old destination is no longer read. No
  migration runs and none is possible: the reader is gone. Settings the old
  page wrote are inert, and the `config-sync/` staging directory under the data
  directory is simply left unread.
- No SQLite schema changed. Config sync never owned a table — it kept its
  configuration in the Host `kv` store and its state as encrypted files — so
  there is nothing to migrate, no schema version bump, and no upgrade
  compatibility surface.
- No vault is contacted. The application makes no S3 or WebDAV request, so the
  SigV4 credential path, the conditional-write probe, and the vault key no
  longer exist to be kept honest.
- The Settings rail is fourteen destinations. `sync` is not a retired id with a
  named fallback: it never appears in the directory or in search results, and a
  stored `sync` selection falls through to the default Appearance page.
- A skill's sibling resource files are no longer carried anywhere. Moving or
  importing a directory-shaped skill still copies the directory it selects;
  what is gone is the bounded, authenticated cross-device transfer of those
  files.

### Kept deliberately

- **The JEV secret broker stays.** `JevServiceForm` and the
  `secret:app:typesafe-jev` reference only borrowed two
  `settings.configSync.*` password label strings for their form. Those labels
  now live under the JEV form's own keys, and the broker is otherwise
  untouched.
- **Remote hosts and RACP are a separate subsystem.** SSH bootstrap, remote
  workspaces, the Remote Hosts destination, and the Remote Agent Control
  Protocol have their own owner, transport, and trust boundary, and nothing
  about them changed here.
- **Plugin marketplace auto-update is untouched.** It updates plugins from a
  plugin source — a different subject with a different transport.
- **The crash reporter stays local.** It still writes dumps and still uploads
  nothing; it was never part of this lane.
