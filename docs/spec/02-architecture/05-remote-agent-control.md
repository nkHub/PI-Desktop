# Remote Agent Control Target Architecture

Status: retired by [ADR 0351](../../adr/0351-remove-remote-hosts.md) / D694. The
subsystem described below no longer exists in the tree.

Remote Agent Control was a post-MVP architecture for driving a second machine:
pair or SSH-bootstrap a headless `pi-host`, reach it over RACP-WS or an inbound
relay, and run sessions and tools there while this desktop kept the UI. It is
removed together with the client transport (`packages/racp`), the server
application (`apps/pi-host`), the Electron Main remote modules, the Remote Hosts
Settings destination, and the shared remote contracts. See
[ADR 0351](../../adr/0351-remove-remote-hosts.md) for the deletion list.

## 1. What remains true

- One process model. A renderer IPC call has exactly one destination: the local
  host-core, the native Pi sidecar, or Electron Main itself. There is no router
  in front of the handlers and no second backend to register.
- One transport. Host communication is the stdio RPC lane described in
  [06-host-rpc-protocol](../03-runtime/06-host-rpc-protocol.md). No WebSocket
  client, tunnel, relay, or pairing handshake exists in the application.
- One trust boundary. Capability grants, plugin permissions, workspace
  containment, and approvals are decided locally. There is no remote principal
  role, no device token, and no remote permission ceiling to intersect with the
  local one.
- Pairing a **browser** over the local network is a different subject with its
  own trust boundary and is unchanged: see
  [03-lan-webui-mvp](../01-product/03-lan-webui-mvp.md) and
  [e2e/lan-webui](../06-delivery/e2e/lan-webui.md).

## 2. Retired terms

These names stay listed so a reader who meets one in an older record, log, or
issue can identify it as retired rather than missing, and must not be reused:

- Processes: `pi-host`, the headless Host bundle, the Host link relay.
- Packages: `packages/racp`, `apps/pi-host`, and the desktop's
  `@pi-desktop/racp` dependency.
- Main modules: `electron/main/remote/` (29 modules),
  `bootstrap/remote-hosts.ts`, `ipc/remote-host-ipc.ts`,
  `ipc/remote-session-ipc.ts`, `plugin-remote-files.ts`, and the
  `backend-router` seam.
- Renderer surface: `components/remote/`, `RemoteHostsPage`,
  `RemoteHostSessions`, `use-remote-projects`, `lib/remote-*.ts`,
  `locales/remote.ts`, `styles/remote-mvp.css`, the `remoteHosts` Settings
  destination, and the `Remote` source option in the Create project dialog.
- Contracts: `types/remote-host.ts`, the thirteen `remoteHost*` invoke
  channels, the `remoteInteractions` event, and `projectGroupCreateRemote`.
- Session model: the `"remote"` value of `SessionSource`, and the
  `remoteWorkspace` / `remoteHostKey` / `remoteHostLabel` / `remoteProjectId` /
  `remoteWorkspaceLabel` summary fields.
- Data: `<dataDir>/remote-hosts.json`, an encrypted JSON record nothing reads.

## 3. Fail-closed residue

Three things look like leftovers and are not; do not delete them as dead code.

- `REMOTE_PROJECT_PREFIX` and the `remote-project:` string checks in
  `rpc/mod.rs`, `db/project_path_migration.rs`, `db/repositories.rs`,
  `ipc/workspace-ipc.ts`, `electron/main/plugin-fs-options.ts`, and
  `plugin-view-scope.ts`. A project row written while the feature existed keeps
  its opaque identity; without the guard that identity would be resolved as a
  relative local path.
- `rpc/remote_tools.rs`, `remote_workspace_for_path`, and the `remote_execs`
  map. No binding can be created any more, but a stored one must keep resolving
  to "not a local workspace" rather than falling through to the local tool
  runner.
- `WORKTREE_REMOTE_UNSUPPORTED` and `MODE_REMOTE_UNSUPPORTED`, which the Rust
  side still returns for such a binding.

## 4. History

The decisions this replaces keep their bodies unchanged and are marked
superseded by ADR 0351: ADR 0205 (the dedicated Host boundary), ADR 0285
(RACP-WS in `packages/racp`), ADR 0286 (remote-host desktop kernel), ADR 0292
(SSH bootstrap), ADR 0293 (SSH password authentication), ADR 0326 (verified SSH
host installation), and ADR 0327 (automatic version realignment).
