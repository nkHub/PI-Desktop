# Remote Agent Control Security Specification

Status: retired by [ADR 0351](../../adr/0351-remove-remote-hosts.md) / D694. There
is no remote agent control surface to secure in this tree.

This specification described the trust model for driving a second machine over
RACP: user and device identity, device enrollment and pairing, role-based
authorization scoped to Host/project/session/operation, the remote permission
ceiling, transport confidentiality, workspace and attachment containment,
gateway and tenant isolation, abuse limits, audit, and revocation. All of it is
withdrawn together with the subsystem.

## 1. What the local trust boundary still enforces

Nothing in the removal weakens the boundaries that remain:

- Capability grants, plugin permissions, workspace containment, and tool
  approvals are decided locally, in host-core and Electron Main. There is no
  remote principal, device token, or second ceiling to intersect with them.
- Provider secrets stay in the local secret store. No relay carries model
  requests, provider headers, API keys, or OAuth tokens.
- Plugin filesystem reads resolve through the local workspace root only.
- Pairing a **browser** over the local network keeps its own trust boundary and
  is unchanged: see [03-lan-webui-mvp](../01-product/03-lan-webui-mvp.md).

## 2. Fail-closed residue

These look like leftovers and are not; do not delete them as dead code.

- `REMOTE_PROJECT_PREFIX` and the `remote-project:` string checks in
  `crates/host-core/src/rpc/mod.rs`, the host-core repositories, and the
  Electron workspace/plugin IPC. A stored project row keeps its opaque
  identity; without the guard it would be resolved as a relative local path.
- `crates/host-core/src/rpc/remote_tools.rs` and `remote_workspace_for_path`.
  A stored remote binding must keep resolving to "not a local workspace" rather
  than falling through to the local tool runner.
- `WORKTREE_REMOTE_UNSUPPORTED` and `MODE_REMOTE_UNSUPPORTED`, which the Rust
  side still returns for such a binding.

## 3. Retired terms

`remote permission ceiling`, `applyCeilingToPairedDevices`,
`approvalLifetimeMs`, device token (`pdt1.`), pairing token (`ppt1.`), host
link route context, gateway tenant isolation, relayed tool execution. None of
these names may be reused for a new mechanism without a new ADR.
