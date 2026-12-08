# Portable configuration sync

Status: retired by ADR 0350 / D693. The subsystem described below no longer
exists in the tree.

Cloud config sync was a host-owned, encrypted S3 workflow with its own Settings
destination. It is removed: `crates/host-core/src/config_sync/` and
`rpc/config_sync_rpc.rs`, the Electron IPC module with its `configSync.changed` /
`configSync.progress` events, the Settings → Cloud sync destination and its five
components, the shared `configSync*` types, channels, and API methods, the
`configSync` i18n block, and the tests and E2E harness that existed for it are
all deleted. See [ADR 0350](../../adr/0350-remove-cloud-config-sync.md).

## 1. What remains true

- The application makes no S3 or WebDAV request and holds no vault. There is no
  vault key, no backup password, no conditional-write probe, and no scheduler.
- Settings that the old destination wrote are inert. A configuration file
  written by it is no longer read, and no migration runs or is possible.
- No SQLite schema changed. Config sync never owned a table: its configuration
  lived in the Host `kv` store and its state as encrypted files under the data
  directory.
- A skill package is still a skill package. A directory-shaped skill is
  imported, scanned, moved, and deleted as a directory, with its `SKILL.md` as
  the document the catalog reads. The sibling-resource transfer surface
  (`package_files`, `write_package_files`, and the `MAX_SKILL_RESOURCE_*` /
  `MAX_SKILL_PACKAGE_*` bounds) existed only for this lane and is removed.
- Settings has no `sync` destination. It never appears in the rail or in search
  results, and a stored `sync` selection falls through to the default page.
- Portable behaviour that never depended on the vault is unchanged: project and
  project-group lists stay device-local, provider/MCP secrets stay in the local
  secret store, and credentials are never exported.

## 2. Retired identifiers

The following identifiers stay resolvable in this record so cross-references
still land somewhere, and must not be reused:

- RPC methods: `configSync.getState`, `.test`, `.configure`, `.syncNow`,
  `.pause`, `.unlock`, `.approve`, `.reject`, `.mapProject`, `.listHistory`,
  `.restore`, `.changePassword`, `.disconnect`.
- IPC channels: `pi-desktop/configSync/*` and the `configSyncChanged` /
  `configSyncProgress` events.
- Error codes: `CONFIG_SYNC_*` (see
  [08-error-codes](08-error-codes.md) §3.1).
- Settings destination id: `sync`.
- Data paths: the `configSyncS3` `kv` key namespace, the
  `pi.desktop.configSyncS3Draft.v1` renderer draft key, and the `config-sync/`
  staging directory.

Nothing reads any of them. They are listed here only so a reader who meets one
in an older record, log, or issue can identify it as retired rather than
missing.

## 3. History

The decisions this replaces remain as records: ADR 0300 (host-owned encrypted
portable configuration sync), ADR 0301 (append-only WebDAV compatibility), the
S3-only configuration backup and synchronization decision, the device-local
project-list decision, and ADR 0303 (skill package resource limits). All are
marked superseded by ADR 0350 and keep their bodies unchanged.
