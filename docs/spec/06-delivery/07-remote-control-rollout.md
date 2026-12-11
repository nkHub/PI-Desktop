# Remote Agent Control Rollout and Acceptance

Status: retired by [ADR 0351](../../adr/0351-remove-remote-hosts.md) / D694. The
rollout this document sequenced no longer exists.

This was the delivery plan for driving a second machine over RACP: milestone
order (contract and headless Agent Host first, transport bindings behind
explicit opt-in, SSH bootstrap pairing, the remote-host desktop profile, then
the unscheduled browser and Gateway milestones), implementation rules, the
validation plan, rollout and rollback, and release acceptance. Its milestones,
acceptance gates, and rollback steps are all withdrawn.

## 1. What is delivered today

The MVP that shipped is the local one this plan said it must not disturb:

- Electron Main as the local orchestrator;
- the Node pi sidecar as the Agent runtime;
- Rust host-core over local stdio NDJSON JSON-RPC;
- loopback-only MCP control under ADR 0203; and
- no public or LAN Gateway listener.

The optional browser surface over the local network keeps its own delivery path
and acceptance catalog: see [03-lan-webui-mvp](../01-product/03-lan-webui-mvp.md)
and [e2e/lan-webui](e2e/lan-webui.md).

## 2. Retired terms

Milestone identifiers R0–R5, "Host bundle", "host bootstrap script", "version
realignment", "remote MVP", "remote-host profile", and the remote-control E2E
scripts (`e2e-remote-*`). The E2E plans that referenced them keep their local
scenarios; the remote ones are gone with the code.

## 3. Amendment history

D373 / ADR 0205, D374, D375, D448, and the SSH install decisions (ADR 0292, ADR
0293, ADR 0326, ADR 0327) shaped this plan between proposal and removal. Their
decision records keep their bodies unchanged and are marked superseded by ADR
0351.
