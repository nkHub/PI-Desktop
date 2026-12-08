# ADR 0348: The Live Voice subsystem is removed

- Status: Accepted
- Date: 2026-12-08
- Related: supersedes ADR 0311, ADR 0313, ADR 0315, ADR 0316; amends ADR 0342

## Context

Live Voice grew into a second product inside the application: a real-time audio
call path in Electron Main, four provider adapters, an owner-validated IPC
surface with its own `MessagePort` protocol, a separate docked widget window, a
call-scoped delegation path ("Live Work") that fed work into bound sessions, a
dedicated Settings destination, two shortcuts, and 26 `LIVE_*` error codes.
That is roughly 1.5k lines of Main code, 2.6k renderer lines, a runtime package
slice, and 21 dedicated test files.

The feature never left developer-mode gating, and it competed with the retained
Dictation path for the same microphone while needing its own consent model,
failure vocabulary, and persistence story. Every part of it had to be reasoned
about twice: once for a typed turn and once for a spoken one.

## Decision

Delete the Live Voice subsystem outright, including Live Work. The application
keeps exactly one voice capability: Dictation, which records audio and inserts a
transcript into the Composer, plus the Host Speech bindings that plugins use.

What is removed:

- The Main call service, adapters, transports, widget window, work bridge, and
  the `pi-desktop/voice/live/*` IPC surface with its `MessagePort` handshake.
- The renderer call controller, PCM session, widget, details and status
  surfaces, preparation popup, Live Work decision notices, and their styles.
- The shared `LiveVoiceSettings` type, its `AppSettings.liveVoice` field, and the
  `voice` Settings destination with its search entries.
- The `voiceToggle` / `voiceCancel` keybindings.
- The Live Work coordinator and operation ledger in `host-runtime`.
- All Live Voice error codes that existed only for that path.

What is deliberately kept:

- `microphone-lease.ts` and `microphone-permissions.ts` stay because Dictation
  depends on them. The lease is narrowed to its single remaining owner, and the
  `LIVE_MICROPHONE_BUSY` code keeps its historical name so a stored error string
  still renders.
- Stored settings are untouched. A profile that previously saved `liveVoice`
  keeps the key; nothing reads it, and Host settings round-trip it unchanged
  rather than rewriting user data.
- The `voice_origin_json` queue column stays in the schema for existing rows.
  Nothing writes it, and recovery never replays work.
- Released changelog entries stay as written: they record what shipped in their
  version and are not live claims about the current build.

## Consequences

- One voice consent, one capture lease, and one Settings surface for voice
  remain, so Dictation no longer shares a busy-state contract with a call path.
- AskTool questions and permission approvals lose their spoken resolution path;
  they are decided in the desktop UI only, which was already the rule for
  permissions, Plan, and Goal.
- Computer use loses the planned stage-3 spoken entry point. A granted desktop
  run is reachable only from a typed or delegated Agent turn, and is unchanged
  otherwise.
- Removing a Settings destination renumbers the directory and retires the `voice`
  search tab; the retired id does not stay resolvable because no stored surface
  selection could ever have pointed at it.
