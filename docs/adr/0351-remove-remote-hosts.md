# ADR 0351: Remote hosts, RACP, and the headless pi-host are removed

- Status: Accepted
- Date: 2026-12-09
- Related: D694, supersedes ADR 0205, ADR 0285, ADR 0286, ADR 0292, ADR 0293,
  ADR 0326, ADR 0327, and the remote-project decisions in
  `remote-project-home-workflow`, `local-agent-remote-workspace-tools`,
  `remote-provider-import`, and `plugin-remote-workspace-reads`

## Context

The remote-host subsystem let this desktop drive a second machine: pair or
SSH-bootstrap a headless `pi-host`, tunnel its loopback port, run sessions on
it over RACP-WS, and read and write its workspace through a local agent that
called remote tools.

It was the largest single subsystem in the tree. On the desktop side alone it
carried 29 modules under `electron/main/remote/`, a 584-line boot, two IPC
modules, 1 639 lines of renderer surface, a Settings destination, seven
renderer helpers, its own i18n catalog, and 36 test files. Standing behind it
were `packages/racp` (the client transport) and `apps/pi-host` (the server
application), a Rust tool-dispatch lane in `rpc/remote_tools.rs`, a release
job that bundled `pi-host` for two Linux architectures, and 3 846 lines of
specification.

This tree is a personal single-user build on one machine. Nothing paired a
host, no bundle was ever installed, and no session ran remotely. The cost was
continuous: a second transport to keep honest, a second process model, a
second trust boundary, a `"remote"` session source branched 84 times in the
renderer, and thirteen ADRs describing a topology that never existed in use.

## Decision

The remote-host subsystem is removed.

1. **Electron Main.** `electron/main/remote/` is deleted. The one shared seam
   in it survives: `sessionForFiles`, moved to
   `electron/main/ipc/workspace-file-scope.ts`, which resolves a session's
   file root from the local host or the native sidecar. `bootstrap/remote-hosts.ts`,
   `ipc/remote-host-ipc.ts`, `ipc/remote-session-ipc.ts`, and
   `remote/backend-router.ts` are deleted, so `ipc/register.ts` handles a
   renderer call directly instead of routing it to a paired host first.
2. **Renderer.** `components/remote/` (4 files), `RemoteHostsPage`,
   `RemoteHostSessions`, `use-remote-projects`, the seven `lib/remote-*.ts`
   helpers, `locales/remote.ts`, and `remote-mvp.css` are deleted. The Remote
   Hosts Settings destination leaves the rail, the search index, and the icon
   map. The Create project dialog offers only **This computer** and **Git
   clone**; the project edit dialog has no remote view; the sidebar has no
   remote project section; the home project switcher lists local projects only;
   the transcript, topbar, and work panel have no remote badge, remote
   workspace view, or remote file preview.
3. **Shared contracts.** `types/remote-host.ts` is deleted, the thirteen
   `remoteHost*` invoke channels, `remoteInteractions`, and
   `projectGroupCreateRemote` leave `protocol.ts`, and `api.ts` loses the
   matching methods and listener.
   `SessionSource` is `"desktop" | "pi-native"`. `SessionSummary` loses
   `remoteWorkspace`, `remoteHostKey`, `remoteHostLabel`, `remoteProjectId`,
   and `remoteWorkspaceLabel`; `ProjectWorkspace`, `ProjectGroupRecord`,
   `ProjectGroupContext`, and the plugin workspace payload lose `remote`.
4. **Session safety.** `lib/remote-session-safety.ts` becomes
   `lib/session-safety.ts` and keeps one function, `sessionAllows`, whose
   contract is unchanged for a local session: a missing capability preserves
   the old behaviour and only an explicit `false` denies it.
5. **Rust.** The `project.group.createRemote` RPC is deleted. The
   `remote_workspace_for_path` lookup, `rpc/remote_tools.rs`, the
   `tools.remoteComplete` / `remoteExecute` / `remoteAbort` notifications, and
   `remote_execs` stay in place as **fail-closed compatibility guards**: a
   stored `remote-project:` row can no longer be created, but one that already
   exists must keep resolving to "not a local path" instead of being handed to
   the local tool runner.
6. **Packages.** `packages/racp` and `apps/pi-host` are deleted, together with
   the desktop's `@pi-desktop/racp` dependency, the `pi-host-bundle` release
   job, and the workspace entries the two packages contributed.
   `packages/shared/src/racp.ts` stays: it is the wire vocabulary the local
   agent host and host runtime still speak.
7. **i18n.** `settings.remoteHosts.*`, `settings.nav.remoteHosts`,
   `nav.remoteProjects`, `chat.fastModeRemote`, and
   `chat.genUi.unavailableRemote` are removed from all nine shipped locales.
8. **Tests and scripts.** The 36 remote test files, seven `e2e-remote-*`
   scripts, and four `test:e2e:remote-*` entries are deleted. Tests that
   covered a local behaviour while only using a remote fixture keep the local
   half.
9. **Specs and ADRs.** The five remote specs become retired stubs, and the
   remote decisions are marked superseded by this record.

## Consequences

- One process model, one transport, one trust boundary. A renderer IPC call has
  exactly one destination: the local host, the native sidecar, or Main itself.
- `.settings-remote-host-pulse` in `styles/settings.css` was shared with the
  LAN WebUI status dot. Its rules stay in use; only the Remote Hosts page that
  also matched them is gone.
- `assertLocalPluginRoot` and the `remote-project:` prefix checks in
  `workspace-ipc.ts`, `plugin-fs-options.ts`, `plugin-view-scope.ts`,
  `worktree-ipc.ts`, and `plugin-ui-ipc.ts` stay. They are one-line string
  guards that fail closed on a legacy project identity, and removing them
  would let an opaque identity be treated as a relative local path.
- `REMOTE_UNSUPPORTED` / `WORKTREE_REMOTE_UNSUPPORTED` and
  `MODE_REMOTE_UNSUPPORTED` stay as error codes because the Rust side still
  emits them for a legacy binding.
- `WorktreeErrorCodes.REMOTE_UNSUPPORTED` therefore also stays in the shared
  enum and in its i18n mapping; it now describes unreachable-in-practice data
  rather than a reachable feature.
- The settings rail is thirteen destinations.
- A data directory that once held `remote-hosts.json` is left alone: the file
  was an encrypted JSON record, nothing reads it, and deleting it would be a
  destructive migration for no benefit.

### Kept deliberately

- **`packages/shared/src/racp.ts`.** The remote *client* is gone; the protocol
  vocabulary is not. `packages/agent-host` and
  `packages/host-runtime/src/host-ports.ts` still describe their own messages
  with it, and it is the reference for the local agent-host contract.
- **The `remote:` session-id guards.** A handful of renderer and Main call
  sites still test `id.startsWith("remote:")`. A retained pane restored from
  an older session list could carry such an id, and the guard keeps it from
  being treated as a local session.
- **LAN WebUI.** Pairing a browser over the local network is a different
  subject with a different trust boundary, and it is unchanged.
- **Remote MCP servers.** ADR 0283 is about OAuth against a remote MCP
  endpoint, not about a paired host, and is unchanged.
