# E2E Scenarios: LAN WebUI

> Part of the [E2E test plan](../04-e2e-test-plan.md). The LAN companion that a
> paired browser reaches on the local network.
>
> The Remote Agent Control scenarios that used to share this file are retired
> with the subsystem itself; see [ADR 0351](../../../adr/0351-remove-remote-hosts.md).
> Scenario template, gates, and traceability live in the plan.

## LAN WebUI MVP acceptance

These scenarios qualify the [LAN companion](../../01-product/03-lan-webui-mvp.md),
not the SSH remote Host, a standalone server, or a public Gateway. For all nine:
**Milestone:** M6+ (WebUI MVP). **Status:** Partially automated — pairing
guards, HTTP commands and organization merge run in
`apps/desktop/test/lan-webui-*.test.mjs` against a real listener and fake Desktop.
`pnpm test:e2e:lan-webui` drives the shipped page in Electron Chromium at phone
size, including on the Electron-equipped CI runner. Real-device steps remain
Draft. Use an isolated Desktop profile, disposable devices and deterministic
fixtures; do not use a user's running instance.

### E2E-269: Enable, pair and shut down

- **Preconditions:** Fresh Desktop profile with projects A and B; a real phone
  on the selected private LAN. Repeat on iOS Safari and Android Chrome.
- **Steps:** Start on a private interface. Open **Add device**, copy the address
  and code, then try pasting six digits with spaces or full-width digits. Scan
  a fresh QR with the phone camera and submit the prefilled code. Open a project
  and a temporary conversation; add project C on Desktop. Repeat with cookies
  blocked, wrong and expired codes, and rapid duplicate submit. Quit Desktop
  and launch it again; reopen the same address in the paired browser. Repeat
  with the saved port in use. Turn off the service in Settings and relaunch.
- **Expected:** No listener by default and no project data before pairing.
  A scan opens the bound origin and clears its fragment without submitting;
  a valid code connects on one submit. The desktop lists the device without
  extra approval. A, B, C and temporary conversations are available. Invalid,
  expired or redeemed codes fail, and blocked cookies show a specific error.
  Desktop restores the exact binding and unexpired pairings, not unused codes.
  A blocked bind does not fall back and can be retried or disabled. Explicit
  disable invalidates credentials, releases the port and stays off on relaunch.
- **Acceptance:** A, E; W01, W06.

### E2E-270: Organize projects and sessions without stealing navigation

- **Preconditions:** Desktop is editing an unsent draft in A. The phone is
  paired. B is a closed multi-root group with existing sessions, one separately
  archived. Seed a duplicate display name.
- **Steps:** Search for B and tap its row. Open a session's action menu, close it,
  then tap that session to read its history. Pin and rename B and rename, pin,
  archive and restore an idle session. Archive and restore B through the
  Archived view. With B archived, send and queue from a B conversation in a
  second tab that loaded before the archive; restore B and send again. Archive
  B while a send to one of its sessions is still being admitted, and while
  work is queued. Make a competing Desktop rename and submit the stale edit.
- **Expected:** One row per group, stable IDs, correct filtered/recent/pinned
  lists; both clients show committed changes without reloading. Archive is not
  deletion and does not cascade; restoring B preserves the separately archived
  session. A stale writer sees the latest value instead of overwriting it.
  A closed action menu does not cover the page or intercept taps; test row and
  menu actions with browser hit testing, not direct calls to the controls.
  Desktop stays in A with draft, focus and scroll intact. Repeating the archive
  against a busy target fails without stopping work. While B is archived its
  history stays readable, the conversation names B as the record to restore
  and shows no composer after refresh, and the stale send or queue starts no
  turn and keeps its text. After restoring B a send in an unarchived session
  runs, while the separately archived session stays read-only. An archive that
  races an admitted send reports busy; one decided first refuses the send.
- **Acceptance:** C, D; W02, W03, W05.

### E2E-271: Create and continue the same session on phone and desktop

- **Preconditions:** Desktop is viewing A. The phone is paired. A usable
  fixture provider has two saved chat models. B has a chat with paged history.
- **Steps:** Double-tap New session in B, send text, stream a reply, then continue
  the same session on Desktop. Queue a second message while busy and cancel it;
  interrupt the named active turn. Reopen the older B chat and load older pages.
  Delay a history response, switch chats, then release it. Load an older page
  in the current chat while a live update refreshes it.
  Create a temporary conversation from its own entry, and one in B by switching
  the new-conversation page to B. Reopen B's chat from the menu's Recent list. Repeat with
  no configured model and with a pre-existing eligible empty conversation in B.
  On the new-conversation page for B, type a draft, choose a model (which
  creates the chat and carries the draft), search for and select the other
  configured model on the phone, and send. Fail the first start of a draft
  with a file, then retry. Retry during a running or queued turn and
  after a competing Desktop model change.
  From idle, send two different prompts simultaneously from Desktop and the
  phone, first without queuing and then with explicit queue admission.
- **Expected:** The initial double-tap/send yields one session and one user
  message. Work runs in B, not A; the other client continues the same ID/history.
  When the phone's turn ends, Desktop's open B shows the phone prompt; a turn
  started on Desktop ends without reloading Desktop's open conversation.
  Concurrent sends never start two active turns in a session. A losing send is
  queued only by request; otherwise its client sees busy and keeps the draft.
  Canceled work never runs and stop preserves partial output. Paging older
  items keeps position, without wrong-project empty reuse or duplicate creates.
  A late page from the previous chat leaves the current transcript and cursor
  intact. A refresh within the current chat still allows its page to load.
  A temporary session has no project and never inherits A or B.
  Missing model blocks send, preserves text and points to Desktop setup.
  The selected model is used for the next turn and is visible on Desktop
  without changing its active conversation or default model. Draft text
  survives the switch. Running work and a newer model choice are not overwritten.
  A sent message shows immediately and is replaced, not duplicated, by the
  Host record; a failed send returns its text to the draft. Recent rows name
  their project, and running sessions stay listed. No conversation exists until
  the new-conversation page needs one; a failed start keeps the draft and its
  file, and its retry creates exactly one conversation that sends both.
- **Automation:** `apps/desktop/test/lan-webui-browser-user-path.e2e.mjs`
  covers the new-conversation page (model choice, first send, project switch,
  failed start and retry) with a fixture Desktop; the Desktop side, streaming
  and concurrent sends stay manual.
- **Acceptance:** B, C, D; W03, W04, W05.

### E2E-272: Resolve eligible tool requests on a trusted device

- **Preconditions:** Desktop and two paired browsers can view an ordinary local
  Agent session. Use a deterministic fixture that prompts for Bash or Write;
  keep a Plan/Goal session for the Desktop-only case.
- **Steps:** Pair the first browser, send a prompt under Ask, allow one request
  and deny the next with a follow-up draft present. Race a Desktop answer,
  retry the same request, reuse the key with a different decision, try from a
  second browser, and disable the device's approvals during a decision. Check
  the saved preference with a Desktop restart. Start a Desktop turn and view a
  Plan/Goal from the browser. Repeat the phone send under Accept Edits, Auto,
  and Inherit with Auto as the Desktop default. Check queued delivery after a
  mode change, delegated work, and a decision after its originating turn ends.
  Where ordinary browser input is supported, answer a typed choice question
  and race a second answer from Desktop; only the first valid answer wins.
- **Expected:** Pairing enables one-time decisions for supported requests in
  the device's own live turns. The card shows the operation label. Allow runs
  the fixture once, and Deny prevents it from running. The first valid
  decision wins. Drafts and Desktop navigation stay intact. Revoked,
  cross-device, mismatched, and settled requests cannot run. Plan/Goal,
  Desktop-originated requests, and requests from a device with approvals off
  stay on Desktop. The browser has no operation for remembered grants or
  changing the permission mode. Accept Edits allows in-workspace writes and
  prompts for Bash. Explicit or inherited Auto lets both run. Queued work
  follows the live Desktop policy within its recorded ceiling. A Host that
  cannot record the ceiling refuses the send and keeps the draft.
- **Automation:** The phone-sized browser E2E pairs and decides requests through
  the HTTP listener. LAN integration tests cover scope, opt-out, and the
  queued send through the Desktop bridge. Host-core's turn permission RPC
  tests cover the live mode matrix and continuation guard.
- **Specs:** [LAN WebUI §4 and §6](../../01-product/03-lan-webui-mvp.md#4-conversation-w04).
- **Acceptance:** C, E; W04, W06.

### E2E-273: Resume across lost responses, Wi-Fi loss and changed epochs

- **Preconditions:** Two clients on a running Desktop; fixture can retain or
  expire cursors, drop a response after admission and pause a streaming turn.
- **Steps:** Lose a create/send response, background the phone, switch Wi-Fi
  off/on, refresh and reattach. Exercise same-key retry, a duplicate event,
  a stale cursor/new epoch and slow-client overflow. Switch sessions while an
  old history page is outstanding. Separately restart Desktop and reconnect
  the same paired browser without re-enabling or submitting another code.
- **Expected:** One original admission per intent, no automatic draft or tool
  replay. A transient disconnect does not stop the turn. Cursor replay or a
  replacement snapshot restores committed and partial content, queue and
  pending input without gaps or duplicates. Late results do not repaint another
  session. After process restart the phone shows actual host recovery state,
  not a fabricated completion, continuing stream or automatic new turn.
- **Acceptance:** C, F; W05.

### E2E-274: Enforce the network boundary and device revocation

- **Preconditions:** Two paired devices, local projects, temporary conversations
  and an SSH-backed project. Use a controlled clock and a second interface.
- **Steps:** Exercise catalog, histories, commands and SSE. Check wrong
  Origin/Host, missing CSRF, the device cap and rejected admin/owner operations.
  Check that an unpaired device cannot list models, and that a paired device
  cannot select an unconfigured model or alter mode or permissions via the
  model endpoint. Check that the picker exposes no credentials or endpoints.
  Remove one device while a temporary history request and stream are in flight;
  sign out on the other, restart Desktop and try the old cookies. Re-pair and
  advance the clock to the pairing expiry; change the desktop address. Inspect
  the fixture profile, logs and caches.
- **Expected:** The SSH-backed project remains hidden. Paired devices have the
  same local WebUI operations, but no generic owner/SSH exemption or raw RPC.
  Removal closes streams and refuses later requests, in-flight results and
  cached mutation results for that device. Other devices remain connected. The
  release also requires canceling revoked devices' not-started queued work.
  Revoked or expired cookies cannot reconnect across a restart. The profile has
  verifiers, not bearer cookies or codes, and there are no credentials in logs
  or authenticated response caches. An unavailable saved address is not
  replaced automatically.
- **Acceptance:** D, E; W01, W02, W06.

### E2E-275: Preserve an existing desktop profile and disable cleanly

- **Preconditions:** Upgrade fixture from before the feature with group/legacy
  project identities, renamed/pinned/archived projects and sessions, partial or
  missing optional preferences, and transcripts. Keep a pre-upgrade inventory.
- **Steps:** Upgrade without enabling sharing; check Desktop. Enable, pair,
  compare the authorized inventory, change organization on each surface, restart,
  and exercise interrupted/repeated metadata import. Disable and use Desktop alone.
- **Expected:** IDs, membership, labels, pins, archives, transcript contents
  and recoverable legacy aliases survive; no duplicate group or empty-profile
  reset. Old sidebar writes do not overwrite newer organization. Private
  navigation stays private. Changes made on either client remain on Desktop
  after disable; no extra writer or listener remains.
- **Acceptance:** C, D, F; W02, W03, W08.

### E2E-276: Phone, keyboard and large-catalog usability

- **Preconditions:** Real iOS Safari and Android Chrome, desktop Chromium,
  English and Simplified Chinese. Warm assets, LAN RTT ≤50 ms, fixture data:
  100 projects, 1,000 sessions, a 2,000-message conversation. Use no paid model.
- **Steps:** Run menu → Projects → Sessions → New conversation → Send → Back. Repeat at
  320 CSS px and 200% zoom, in both phone orientations, with the soft keyboard,
  Chinese IME, keyboard-only navigation and a screen reader. Search for a late
  page, load older history, and measure catalog readiness and peer edits over
  30 runs. In a desktop window at least 1024 CSS px wide, use the rail to open
  a project and a conversation, organize a row with a secondary click, start a
  new conversation and disconnect. Record device/browser/OS and Desktop
  candidate/base revisions.
- **Expected:** Reachable labeled actions, ≥44 CSS px touch targets, no
  obstructed composer, horizontal page scrolling or accidental IME send. Back
  restores the prior list position. Screen readers announce important states
  rather than every token. At p95 the initial usable catalog and committed
  peer changes each take ≤2 seconds; initial history fetch contains at most
  100 items. The rail marks the open page, lists a new conversation, never
  covers the page, and is absent on phones, narrower windows and pairing.
- **Automation:** `apps/desktop/test/lan-webui-browser-user-path.e2e.mjs`
  covers the phone journey at 390 CSS px (drawer, Search, lists, new
  conversation) and the rail journey at 1280 CSS px with a fixture Desktop; real devices, screen readers and timing stay manual.
- **Acceptance:** C, D; W07.

### E2E-277: Send files and images from the LAN browser

- **Preconditions:** A paired browser can open a writable local Agent project
  conversation and a temporary conversation. Use a deterministic fixture
  provider, a text file, a supported image, and an oversized file.
- **Steps:** Select two files and remove one, switch conversations and return,
  then send. Repeat with no text and queue an attachment during a reply.
  Cut the connection during send, reconnect and explicitly retry the same
  draft. Try a forged image MIME, oversized selection, archived or Plan
  session, and device revocation during upload admission. Reopen accepted
  work in the browser and on Desktop.
- **Expected:** Only the selected files are transferred on Send or Queue, in
  order, to one turn in the intended session. A compatible model can inspect
  a supported image and ordinary files use normal file-tool access. On
  failure the draft survives; a proven replay does not repeat admission.
  Invalid uploads do not start a turn or write to a project. A forged MIME
  does not inline arbitrary bytes. Web history and the queue show metadata
  only; Desktop uses its ordinary attachment display and permission policy.
- **Specs:** [LAN WebUI conversation and access](../../01-product/03-lan-webui-mvp.md).
- **Acceptance:** B, C, E; W04, W05, W06, W07.
