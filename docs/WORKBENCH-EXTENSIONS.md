# Workbench extensions (0.9.2)

Version 0.9.2 includes these workflows on the existing pinned Grok Build engine. Hosted integration acceptance remains separate from local implementation and package validation.

## Reference chats

Open a chat and expand **Reference chats** above the composer. Version 0.9.2 supports up to **10** other current chats; 0.9.1 supports three. Select recent messages, user messages or an extended excerpt, and use **Preview reference context** before sending. References may cross projects. Archived chats and hidden projects are excluded; self and duplicate references are refused. Review the excerpt before sending it to a different provider.

The next prompt includes bounded, explicitly quoted context while the visible user message records reference names and scopes. Source chats remain unchanged. The complete reference context, including labels and the quotation wrapper, stays within 14,000 characters. Excerpt space is divided equally across selected chats, up to 4,500 characters per chat, so later selections also contribute. More selected chats mean shorter excerpts. Recent/user scopes select at most 16 messages; extended scope selects at most 40, from a bounded 200-entry tail. Individual messages are bounded to 2,000 characters. This is an excerpt, not a complete journal merge. Nested references are not expanded. Selection is retained with composer recovery drafts and cleared after a successful send. Referenced prompts cannot be queued while a turn is active.

## Visual Design Mode

In **Desktop & read aloud → Documents, browser & desktop workflows**, enable the browser workflow and open a local development URL in the separate task browser. Expand **Visual Design Mode**, enable element selection, click an element in the browser and choose **Read selected element** in Workbench.

Review the element selector, bounded text, rectangle and selected computed styles. Enter a design instruction and optionally include a screenshot of the visible preview. **Send design instruction to Grok** submits the reviewed selection through ordinary agent prompting and approval rules. It does not directly rewrite a DOM or source file. Selection clicks are intercepted while selection is enabled; disable it to interact normally.

Only explicitly opened loopback/private-address development origins qualify. Remote public pages and local-looking public hostnames are refused. Navigation invalidates the reviewed selection. Password/file inputs and iframe elements cannot be selected. The preview has no Node integration or desktop IPC. Page-supplied selectors/text remain untrusted data. Screenshots are bounded, stored as normal owned media and included only when selected.

## Dictation

Open **Settings → Workbench extensions → Speech transcription** and save an OpenAI-compatible API base URL, transcription model and optional key. The default example is `https://api.openai.com/v1` with `whisper-1`; it is editable for another compatible service or a local server. Workbench submits multipart audio to `<base URL>/audio/transcriptions`. This is separate from Grok speech generation/read aloud and does not use a Grok subscription as an arbitrary transcription credential.

Press **Dictate**, speak, then **Finish recording**. The returned text enters the owning composer's draft for review; it is never automatically sent. Recordings stop after 60 seconds and are limited to 10 MiB. Microphone permission is temporarily armed only by this control, for the main Workbench renderer and audio only. Cancellation or switching chats stops recording and discards stale results. No recording is written to the media library. Transcription sends audio to the configured service, which can require its own billing and retention settings.

HTTPS is required except for HTTP loopback. Redirects are refused. Requests time out after 60 seconds, responses are bounded, and cancellation aborts the upload/request. Keys use optional system encryption or session memory. A blank key retains an existing credential; the remember checkbox applies when supplying a new credential.

## Background Director and task board

Enable **Background Director** in Workbench extensions to authorize the agent to create one isolated coding worktree using the project's existing configured test actions. The agent receives `workbench_background_status` and `workbench_background_task`. The latter requires a prompt and one to ten existing test action IDs; it cannot define new executables or command arguments. The ordinary project trust, permission controls and clean committed-source requirement still apply. Nested managed tasks and concurrent managed writers are refused.

Director guidance is added to future prompts, including existing chats. It encourages delegation; model compliance is not guaranteed. Workers retain the selected model/mode through existing task configuration. Tests run after the coding turn. Applying selected files remains a separate reviewed action. There is no automatic commit, push, PR publication or merge added by this feature.

Completed, failed, canceled or interrupted managed tasks deliver a durable result notice to the originating chat, including test outcomes and a button to open the task chat. Delivery uses a stable ID and survives restart without duplicating notices. Restart never replays an interrupted task. Delivery records a result; it does not silently send an additional paid model turn.

Use **Task board** in the toolbar to view chats grouped by needs attention, working and ready/completed. Open a card to return to that chat. The board reflects actual status, queued prompts and unread results; it does not change a task's execution state.

## Usage history and accounts

**Usage history** records up to 20,000 new turns, with UTC date, chat/project, selected account/model and reported per-turn counters. Missing counters, cumulative process usage and partial/missing costs remain explicitly unknown. Daily known totals are separate from unknown counts. The ledger does not reconstruct old history, measure provider billing, infer SuperGrok quota or promise a spending limit. Clearing the ledger leaves chats and external billing unchanged.

The activity calendar shows locally recorded turns over the last 365 UTC dates. Select a day to filter the daily table; arrow keys move among days. Empty cells mean no locally recorded turns, not a verified external account inactivity or billing result.

Under **Saved accounts**, add a named account, select it, then use **Settings → Account** to sign in or save its xAI API key. Up to ten added profiles are supported. Original profile data stays in its original location. Added profiles use separate native Grok homes, OAuth files, sessions and xAI key storage under the desktop profile. Only the shared configuration is copied atomically; OAuth/MCP token files and native sessions are never copied between account homes. Added profiles do not inherit an unrelated environment xAI key.

Custom provider profiles and configuration remain shared across these account selections. Inline secrets already placed in that configuration are part of the shared configuration; separate native sign-in homes do not create a security boundary between local desktop profiles.

Switch only while all turns, queues, media/application jobs and managed tasks are idle. Switching disconnects helpers, revokes paired remote access, stops messaging and pauses schedules/PR watches so a different account cannot silently inherit their execution. Chat text stays visible. Native session IDs are saved per account and restored only when returning to that account; the desktop transcript is not automatically sent to a fresh native session. This is local account selection, not concurrent multi-account execution. Native OAuth expiry/refresh behavior stays owned by Grok.

## Messaging bridges

Workbench includes polling bot adapters for **Telegram, Discord and Slack**. It does not implement all of grok-app's messaging platforms. No public webhook listener, incoming firewall rule or tunnel is required.

In Workbench extensions, select a service, one exact channel/chat ID, one allowed sender ID and one existing desktop chat. Enter the bot token locally. Separately enable prompt/stop control and outgoing status/assistant replies. The latter authorizes publication to that channel; leave it disabled to prevent outgoing messages. Tokens use session memory unless system encryption is selected when saving. Settings never return the token.

Use a dedicated bot and channel; do not share a Telegram bot's update stream with another bridge or webhook consumer. Telegram uses `getUpdates` and `sendMessage`. Discord uses bot authentication, channel message history and message creation; the bot needs channel access, history/send permissions and access to message content. Slack uses `conversations.history` and `chat.postMessage`; configure appropriate channel history scopes, `chat:write` for replies, and channel membership. Service installation, bot setup, credentials, policy eligibility and hosted permissions remain the user's setup steps.

Start each bridge explicitly after every application restart/account switch. Starting establishes a quiet baseline and skips existing messages. Polling is once per minute, including Slack's constrained polling tier. Supported commands from the exact allowed sender/channel are:

```text
/status
/ask <prompt>
/stop
```

Control must be enabled for `/ask` and `/stop`. Replies are sent only with outgoing publication enabled. New prompts use ordinary agent execution; approvals and structured questions remain on the desktop. Only one messaging turn per bridge is admitted at a time, while polling can still process `/stop`. Messages older than five minutes are ignored. Cursors are claimed durably before effects, so a crash or uncertain delivery does not automatically replay a command. A busy/unavailable chat can reject the command; inspect the desktop before issuing a new request. Oversized/truncated backlogs, network failures and rate-limit errors stop the affected bridge for explicit re-baselining. There is no silent retry of uncertain publication. Replies are bounded to 1,800 characters, omit raw reasoning/tool output and suppress automatic mentions/link expansion where supported.

Stopping a bridge revokes further processing/publication, including results of an in-flight turn. It does not cancel an already accepted desktop turn; use **Stop turn** or an allowed `/stop` before stopping the bridge. External delivery is not exactly-once. Provider/network behavior can leave an uncertain outcome; check the destination before sending again.

## Multiple models per provider

In **Settings → Providers**, keep the default routing ID and add extra models, one `routing-id [context-window]` per line. Omitted extra context limits use the profile's default limit. Up to 30 unique models share one endpoint, API format and credential. Preview shows every native model definition and preserves existing configuration text.

The profile's default native model ID stays compatible with existing chats/schedules. Additional IDs derive stably from the routing ID. Use **Model in this provider** or the native composer model control to choose one. The chosen chat model ID is retained across reconnects and checked before each prompt. Removing a selected model produces an explicit selection error rather than silently substituting a model. Native auxiliary requests, such as summaries or image descriptions, follow the engine's configuration and may use another model through the endpoint; a profile is not a billing or model-use enforcement boundary. Hosted model/tool-calling compatibility is still provider-dependent.

## Validation boundaries

Backend fixtures cover excerpt ownership/bounds, usage accounting, separate account homes, model/key routing, multipart transcription/cancellation and all three messaging protocols. Managed task tests cover real Git worktrees/tests plus idempotent origin-chat delivery. GUI acceptance uses the real embedded engine against a disposable local compatible endpoint, a synthetic microphone, a local transcription endpoint and a real isolated local browser preview.

These checks do not establish physical microphone quality, real hosted STT/provider acceptance, live Telegram/Discord/Slack delivery, a second real OAuth account lifecycle, production account quota availability or a published portable package. Setup credentials and live-service acceptance remain separate from local implementation evidence.
