# Grok Workbench

A Windows-first desktop graphical user interface (GUI) with **Grok Build built in**, supporting Grok account OAuth and xAI API keys. The target is comparable local coding workflows to Codex wherever Grok supports them. This is an independent Apache-2.0 project; full workflow parity is still being developed.

**0.9.2 alpha · Windows 10/11 x64 · portable executable.** Linux x64 packages are experimental; macOS Intel/Apple Silicon packages are **UNTESTED until volunteer desktop validation**. See [platform notes](docs/EXPERIMENTAL-PLATFORMS.md), [TODO.md](TODO.md), the [parity audit](docs/PARITY.md), and [validation evidence](docs/VALIDATION.md).

**New in 0.9.2:** attach up to ten reference chats with a shared 14,000-character context budget and a scrollable picker. See [release notes](docs/RELEASE-0.9.2.md) and [setup and scope](docs/WORKBENCH-EXTENSIONS.md).

**Included from 0.9.1:** reference chats, local visual Design Mode, microphone dictation through a configured transcription service, opt-in background Director with durable result delivery, a chat task board, UTC usage history, separate saved account profiles, Telegram/Discord/Slack bot bridges and multiple models per provider. See [release notes](docs/RELEASE-0.9.1.md). See [setup, scope and validation limits](docs/WORKBENCH-EXTENSIONS.md).

**New in 0.9.0:** opt-in Office copy editing and slides, PDF/OCR, illustrated JMP reports, reviewed file organization, a separate task browser, creative batches, research libraries, audio editing and editable vector graphics. Includes selected-window desktop control and prompt-driven read aloud. The embedded engine stays at 1.0.45. See [changes](docs/RELEASE-0.9.0.md) and [workflow setup and limits](docs/DESKTOP-WORKFLOWS.md).

**Included from 0.8.5:** scheduled automations, PR monitoring with optional automatic continuation, paired mobile/REST access, native provider profiles, local PDF/Office/Markdown/media previews, an isolated website preview browser, six-language navigation/common controls, expanded appearance preferences, and experimental platform packages. The embedded engine remains Grok Build 1.0.45 with the tested MCP HTTP compression backport. See [changes](docs/RELEASE-0.8.5.md) and [setup, scope and acceptance limits](docs/EXTENDED-WORKBENCH.md).

[Project website and quick-start tutorial](https://robbyjo.github.io/Grok-Workbench/) · [Website source and hosting instructions](docs/WEBSITE.md)

[Windows x64 portable](https://github.com/robbyjo/Grok-Workbench/releases/download/v0.9.2/Grok-Workbench-0.9.2-Portable.exe) · [Experimental Ubuntu x64 .deb](https://github.com/robbyjo/Grok-Workbench/releases/download/v0.9.2/Grok-Workbench-0.9.2-linux-amd64-EXPERIMENTAL.deb) · [Linux x64 archive](https://github.com/robbyjo/Grok-Workbench/releases/download/v0.9.2/Grok-Workbench-0.9.2-linux-x64-EXPERIMENTAL.tar.gz)

**UNTESTED Mac builds:** [Apple Silicon](https://github.com/robbyjo/Grok-Workbench/releases/download/v0.9.2/Grok-Workbench-0.9.2-macOS-arm64-UNTESTED.zip) · [Intel](https://github.com/robbyjo/Grok-Workbench/releases/download/v0.9.2/Grok-Workbench-0.9.2-macOS-x64-UNTESTED.zip). Both declare macOS 13.0 minimum and use ad-hoc signatures without Apple notarization. [Checksums](https://github.com/robbyjo/Grok-Workbench/releases/download/v0.9.2/SHA256SUMS.txt) · [Release notes](https://github.com/robbyjo/Grok-Workbench/releases/tag/v0.9.2).

**New in 0.8.4:** structured Grok questions, automatic editor/file/Git refresh with draft comparison, per-turn reported-edit review, persistent unread results, and screenshot paste/file drops. See [0.8.4 changes and limits](docs/RELEASE-0.8.4.md).

**Included from 0.8.3:** clearer Updates groups, properly spaced options and buttons, and visible progress while saving desktop preferences. Storage acceptance waits for the real write and verifies the saved budget. See [0.8.3 changes](docs/RELEASE-0.8.3.md). Includes [selectable permissions and categorized Settings](docs/RELEASE-0.8.2.md), [appearance controls](docs/RELEASE-0.8.1.md), [task → test → review](docs/TASK-WORKFLOW.md), [Monaco editor](docs/CODE-EDITOR.md), profile backup and CI publication workflows. [Code signing policy](docs/CODE-SIGNING-POLICY.md) · [Privacy](docs/PRIVACY.md); SignPath enrollment/approval remains pending.

## Run on Windows

1. Put `Grok-Workbench-0.9.2-Portable.exe` in a writable folder and open it. Electron, Node, the native Grok engine and its app-local Microsoft C++ runtime are included. There is no Grok CLI installation step.
2. Click the **account circle / Sign in to Grok** directly above **Settings**. You can sign in before opening a project. Choose **Sign in with Grok (OAuth)** and complete browser sign-in, or enter an xAI API key locally and save it. OAuth is saved in your Grok profile; API keys default to Windows encrypted storage. Both are reused after application restarts and Windows reboots on the same Windows account/machine. Uncheck **Remember with Windows encrypted storage** for a session-only API key. Authentication is also available in **Settings → Account** without a selected chat.
3. Successful OAuth sign-in closes the account/settings dialog. If Settings has an unsaved configuration draft, its confirmation announces sign-in success and lets you keep editing. Open a project and send a prompt. Tool approvals and project-trust requests appear above the composer. **Stop turn** cancels the turn. Git and your project's development tools are needed for the corresponding workflows.
4. Open **Settings → Integrations → MCP servers** to add a STDIO command or HTTP/SSE endpoint, test the connection, edit configuration, and inspect effective tools/policies. Reconnect after changing configuration. MCP servers can require their own Node/Python/tools and provider sign-in. The optional [official GitHub OAuth MCP integration](docs/GITHUB-MCP.md) has real identity-check acceptance.

The alpha is unsigned. Model requests require network access and account access/billing. The portable launcher extracts application files into a temporary directory while running.

Free SignPath Foundation signing is being evaluated; the project has not applied or been approved. See the [eligibility assessment](docs/SIGNPATH.md) for current requirements and gaps.

## Local workflows

On Linux and macOS, updates are manual and application data lives in the standard system application-data folder. Native session pruning/restoration and Windows Sandbox preparation are unavailable. Remembered provider/xAI keys require secure system encrypted storage; session-only keys work when no Linux keyring is available. See [platform setup and volunteer checks](docs/EXPERIMENTAL-PLATFORMS.md).

- Projects and chats: pins, groups, bulk organization, rename, archive and reversible sidebar removal; SQLite history with paginated literal search and matching-message navigation.
- Coding: streamed Markdown/reasoning/tool activity/plans, exact approval choices, cancellation and session resume; advertised model/effort/mode controls; CLI session import, fork, file checkpoints and reviewed rewind with recovery records.
- Task controls: steering, bounded prompt queues, background/subagent dashboard, owned-task kill and subagent inspect/cancel; up to eight concurrent native connections.
- Files and Git: persistent editor tabs, syntax highlighting, bounded literal project filename/content search and a UTF-8 editor with durable drafts and stale-content checks; file/chunk stage/unstage/revert, local inline review comments, reviewed commits, clean-only branches, non-force push, and optional authenticated GitHub CLI PR listing/draft publication. Remote reviews support explicit, head-bound COMMENT/APPROVE/REQUEST_CHANGES submission; approval/request-changes live acceptance needs a non-author PR.
- Worktrees: branch/base selection, attach, native conversation handoff, reviewed apply to a clean target, recoverable archive and detached restore.
- Terminals: multiple PowerShell/pwsh/cmd/Git Bash tabs, bounded persistent scrollback, and explicit editable terminal context for the next agent prompt.
- Integrations: original Grok tools, MCP, OAuth, skill/plugin lifecycle, instruction/rule/hook editors, effective policy views and reviewed project setup/actions.
- Desktop: usage/cost indicators, context display when reported by the engine, opt-in notifications, configurable shortcuts, keyboard focus and reduced-motion support; diagnostics, bounded history storage and renderer crash recovery.

**Settings → Appearance** provides dark/light backgrounds, UI text scaling from 100–175%, and an independent 12–24 px font size for the chat/log, tool output, diagnostics and terminal. Choose **Save appearance** to apply immediately and retain it after restart. UI scaling also resizes editor text; open terminals and editors update without losing their contents.

Settings has category tabs for General, Appearance, Models & permissions, Account, Integrations, Configuration, Projects & sessions, Keyboard shortcuts, Storage & diagnostics, and Updates. Arrow keys, Home and End navigate the categories. Switching tabs retains drafts; closing Settings still checks for unsaved configuration source edits. Each section has its own save action.

**Settings → Models & permissions** exposes the current chat's engine-advertised model and reasoning choices. These also remain beside the composer. They are available while the chat is idle, including after an interrupted turn; a disconnected chat reconnects before applying a change. **Connect to refresh model choices** loads the engine's current session choices. Workbench does not impose Grok 4.7 or High as the only choices: the actual list depends on the selected engine, authentication/account and configured model definitions. Models without configurable reasoning do not advertise an effort selector. Use Account to check authentication or Configuration to inspect native model definitions.

The permission selector below the message box changes the current chat's saved mode. It also appears under **Settings → Models & permissions**:

- **Always ask:** Grok asks when a tool needs permission; existing allow rules still apply.
- **Approve for me:** Grok's Auto classifier reviews tool calls and approves those it considers safe. Risky actions may still ask. Requires Auto mode to be enabled by the engine.
- **Approve all:** allows tool execution without individual approval prompts. Project trust, deny rules, hooks and managed engine restrictions still apply.

Change modes while the chat is idle. A disconnected chat can save its choice without connecting; it is sent when the native session next starts or resumes. Existing chats that have no saved choice show **Grok default** until you pick a mode. Workbench does not answer pending approval/trust requests on behalf of the classifier. See [Grok's permission modes](https://docs.x.ai/build/features/permissions).

In Settings, choose the same three options under **Permission mode for new chats**, then **Save default permissions**. The default survives restart and applies when creating a chat; existing chats retain their individual mode. Changing a chat's selector leaves this default unchanged.

When an approval offers **“Yes, and don't ask again for anything”**, selecting it enables the engine's always-approve mode and remembers it for that chat across reconnects/restarts. Choose **Always ask** in the chat's permission selector to turn prompts back on. **Allow once**, command/tool-specific grants and project trust retain their separate scopes; managed rules and engine-enforced restrictions still apply.

## Media and attachments

**Included in 0.9.0:** [Windows desktop control and prompt-driven read aloud](docs/DESKTOP-AND-READ-ALOUD.md) use the existing embedded engine. Choose one window in **Desktop & read aloud** for experimental desktop actions, or ask Grok to read text, a PDF or Word DOCX aloud. Live native-window and four speech-source checks passed. Scanned PDFs can use the new OCR workflow first; older `.doc` files need conversion.

The same panel now includes [Office, shopping, art, science and chess workflows](docs/APPLICATION-WORKFLOWS.md): opt-in Word/Excel creation, separate editable Blender scenes, new-document Krita MCP drawing, native JMP graphs/regression, cart arithmetic and legal chess moves/PGN. Selected-window control adds drag, double-click and application shortcuts. Live Grok checks passed for all six workflows, including a local practice shop and offline chess puzzle. Real retailer checkout, Lucas Chess/chess.com UI play and arbitrary application proficiency remain unvalidated. The embedded engine remains unchanged.

Use **Media** to generate images, speech or 1–15 second video, preview images, and play audio/video in the GUI. Export, attach or delete stored outputs. Sound generation currently means text-to-speech; general music and sound-effect generation are not implemented. Video uses the upstream 480p generation client. API-key/provider permissions determine available services.

Image, speech and video generation/playback passed with real **OAuth**. Video acceptance temporarily enabled account coding-data retention with explicit user consent, then restored and verified the original zero-data-retention setting. Video access can be blocked by zero-data-retention policy; the GUI shows that error and offers explicit account privacy controls. It does not silently change privacy. Protected remote-bucket video output is not downloaded by this GUI.

Select **Attach files** for up to five files per prompt, up to 50 MiB each. Images up to 8 MiB are supplied inline, bounded text is supplied as text, and other files are supplied as local references. Audio/video/PDF/binary interpretation depends on the model's tools; accepting a file does not guarantee native multimodal understanding. Attachments are copied into the desktop profile and survive composer recovery. Media storage has a 256 MiB/1,000-file ceiling. Generated and imported images/audio/video have private local previews; arbitrary HTML is not rendered.

## Data and execution

Portable state, histories, drafts, media, terminal scrollback, diagnostics and the Grok profile live in **`Grok Desktop Data` beside the executable**. Move the executable and that folder together. Grok Workbench retains this legacy directory, application ID and configuration/archive identifiers so the rename preserves existing chats, authentication, attachments and worktree recovery records. Absolute project paths and external MCP dependencies must still exist at their configured locations.

Grok's original authentication manager owns OAuth sign-in/refresh in `Grok Desktop Data/grok`. API keys default to Electron's Windows encrypted storage; a copied encrypted key may require re-entry on another computer/account. Normal launches do not copy credentials from other profiles. Fresh USER-PC OAuth sign-in, a real model request, full app restart and native session resume passed without credential transfer. Windows reboot and forced token expiry were not tested.

Development/unpacked launches retain the legacy `grok-desktop` app-data directory and ordinary Grok home. `GROK_DESKTOP_DATA_DIR` and `GROK_HOME` override them; use absolute paths. History is stored transactionally in SQLite, with atomic metadata JSON backups and corruption recovery. The configurable history budget is 64–2,048 MiB (default 512); new turns are blocked near the budget until history is pruned. Media, terminal scrollback and diagnostics have separate limits. Version 0.7.0 also provides an aggregate profile admission budget (default 4,096 MiB) and explicitly reviewed native session export/prune/restore; see [profile storage](docs/PROFILE-STORAGE.md). Admission control cannot stop writes by already running or external processes. Pruning/deleting desktop history removes those records; export anything you need first.

The workflows introduced in 0.7.0 include [remote GitHub reviews](docs/GITHUB-REVIEWS.md), [portable replacement/rollback](docs/PORTABLE-UPDATES.md), editor tabs/syntax/project file search, native MCP resources/templates/prompts browsing, effective instruction order and read-only managed policy. **Upgrade from 0.7.0 or earlier manually:** close the app, replace only the executable and keep `Grok Desktop Data` beside it. The 0.7.0 updater cannot read the new format-2 update manifest. Version 0.8.0 adds verified profile backups for explicitly approved compatible engine upgrades; unknown formats remain blocked. This release is unsigned; no paid signing service was configured.

**Project settings → Isolated Windows Sandbox project copy** prepares a bounded project snapshot and reviewed `.wsb` launch configuration. The Windows Sandbox optional feature is required. Host authentication and the original project are not mapped; guest sign-in is fresh and disappears with the guest. Networking defaults off and must be explicitly enabled for online services. Project-copy changes remain in the displayed recovery folder for manual review. Live Sandbox acceptance is open because the host cannot reboot during an ongoing experiment. Normal Workbench launches still run agent tools with your Windows permissions; this optional guest launch does not turn on an in-process AppContainer broker. See [Windows isolation](docs/WINDOWS-ISOLATION.md).

The renderer has no Node access. A sandboxed preload exposes allowlisted, sender-validated IPC. Each chat's native engine runs in an app-owned helper process with isolated native global state. The private loopback ACP socket uses a random secret. File APIs canonicalize workspace paths and reject Git metadata, path escapes, hardlinks, invalid UTF-8 and stale saves. Review hashes detect intervening edits but are not locks against other writers.

**Grok's OS-level agent sandbox is unavailable on Windows in the inspected upstream source.** Approvals are not a Windows filesystem sandbox. Terminals, hooks, project actions and allowed agent tools execute as the current Windows user. Project trust and tool approvals are separate controls.

## Build and verify

Developer prerequisites: Node.js **24+**, npm, Git, Rust **1.95.0**, and MSVC C++ build tools/Windows SDK. `PROTOC` can select a protobuf compiler; otherwise a compiler on PATH or a checksum-pinned Windows download is used. The first native build can take several minutes. End users need none of these engine build tools.

```powershell
git clone https://github.com/robbyjo/Grok-Workbench.git
cd Grok-Workbench
npm ci
node node_modules/electron/install.js
rustup toolchain install 1.95.0 --profile minimal
rustup default 1.95.0
npm run engine:build
npm run build
npm start
```

```powershell
npm run dev
npm test
npm run test:ui
npm run package:portable  # compiles the engine and packages the executable
npm run test:portable     # actual launcher, MCP, PTY and profile relocation
npm run test:desktop-use:fixture # isolated visual GUI/MCP probe; no live inference
npm run test:live         # real billable OAuth coding/MCP acceptance
npx tsx scripts/task-acceptance.ts --run
npx tsx scripts/media-acceptance.ts --run
```

An optional [desktop-use experiment](docs/DESKTOP-USE-PROBE.md) tests screenshot,
click and typing behavior in a disposable window. Live model trials are explicitly
invoked and are separate from fixture acceptance and supported app features.

Media acceptance does not change account privacy unless `--temporary-retention` is explicitly supplied after obtaining account-holder consent. It records the original setting and restores/verifies it in `finally`.

The original CLI is an optional compatibility/development fixture: `npm run runtime` downloads a pinned executable for CLI import and legacy transport tests. It is excluded from the current distributable. An absolute CLI path can still be selected in Settings; media generation requires the built-in engine.

The [Windows CI workflow](.github/workflows/windows.yml) builds the pinned Rust source, checks source and packaged GUI tests, launches/relocates the real portable executable, exercises private current-version replacement/restart/rollback, and uploads the executable with SHA-256 and compatibility-manifest sidecars. It uses no model credentials. In a managed workspace, a Chromium ACL error may require read/execute permission on the Electron runtime directory; keep Chromium's sandbox enabled.

## Sources and licensing

The engine embeds [Grok Build](https://github.com/xai-org/grok-build/tree/2bdd1d6a6369de0e8c68132ea4539e9abd9e14a8) at pinned revision `2bdd1d6a6369de0e8c68132ea4539e9abd9e14a8`, using its original Rust agent and authentication implementation. [Build modifications](native/UPSTREAM-CHANGES.md), Cargo.lock, upstream Apache license and generated Cargo dependency notices accompany the engine. [THIRD-PARTY-NOTICES.md](THIRD-PARTY-NOTICES.md) describes distribution obligations. No Codex application code or assets are embedded. The reference checkout and optional CLI are excluded from packaging.
