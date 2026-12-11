# 19. Remote Agent Control Protocol

Status: retired by [ADR 0351](../../adr/0351-remove-remote-hosts.md) / D694. The
`PI Remote Agent Control Protocol` (`RACP`) has no implementation in this tree
and is not a contract anyone may code against.

The protocol was a normative-but-unimplemented target for driving a second
machine: pair or SSH-bootstrap a headless `pi-host`, reach it over `RACP-WS`
(first deployed over an SSH tunnel), and run sessions, tools, attachments, and
approvals there while this desktop kept the UI. Its v1 operation catalog, event
replay and backpressure rules, transport mappings, limits, and error taxonomy
are all withdrawn. The client transport (`packages/racp`), the server
application (`apps/pi-host`), and the desktop's remote modules are deleted; see
[ADR 0351](../../adr/0351-remove-remote-hosts.md) for the full list.

## 1. What replaces it

- Host communication is the local stdio RPC lane described in
  [06-host-rpc-protocol](06-host-rpc-protocol.md). One desktop speaks to one
  local host-core; there is no second backend, envelope version negotiation, or
  transport profile to add.
- Agent execution stays in the Node sidecar on the same machine. Nothing
  forwards a turn across a network boundary.
- Pairing a **browser** over the local network is a different subject with its
  own trust boundary and is unchanged: see
  [03-lan-webui-mvp](../01-product/03-lan-webui-mvp.md) and
  [e2e/lan-webui](../06-delivery/e2e/lan-webui.md).

## 2. Retired terms

Stable names, listed so an older record, log, or issue can be identified as
retired rather than missing. Do not reuse them for a new mechanism:

- `RACP`, `RACP-WS`, `RACP-HTTP`, `RACP-GRPC`, `RACP message envelope`,
  operation catalog, event replay cursor, attachment transfer.
- `pi-host`, the headless Host bundle, the Host link relay, Host pairing,
  device token, host installation realignment.
- `packages/racp` and the thirteen `remoteHost*` invoke channels.

## 3. Amendment history

D373 / ADR 0205, D374, D375, and D448 (RACP-WS binding notes) described this
protocol between its proposal and its removal. Their decision records keep
their bodies unchanged; the subsystem itself is gone.
