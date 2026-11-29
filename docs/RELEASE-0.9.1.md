# Grok Workbench 0.9.1 alpha

This release adds connected workbench workflows on the existing embedded **Grok Build 1.0.45**, source revision `2bdd1d6a6369de0e8c68132ea4539e9abd9e14a8`, binding 0.6.0. Existing desktop profiles/history and the native storage contract are retained.

- **Reference chats:** attach bounded excerpts from up to three other chats, preview the context and retain visible source receipts.
- **Visual Design Mode:** select an element in a local development preview, inspect its selector/styles and send an instruction with an optional screenshot.
- **Dictation:** record microphone audio through a configured compatible transcription endpoint and insert the result into the draft for review. No automatic sending.
- **Background Director:** opt into isolated coding worktrees with configured project tests, durable completion notices in the originating chat and a chat task board. Applying changes still requires review.
- **Usage and accounts:** UTC usage history/activity calendar, explicit unknown/partial accounting and separate saved native sign-in homes and xAI keys. Custom provider configuration remains shared.
- **Messaging bridges:** opt-in Telegram, Discord and Slack polling bots, bound to one channel, allowed sender and desktop chat, with separate prompt/stop and outgoing-reply controls.
- **Provider model collections:** up to 30 models share one endpoint/key, with stable native selections retained across reconnects.

Open **Settings → Workbench extensions** for Director, account profiles, transcription, messaging and usage. Reference chats appear above the composer; Design Mode is in the task-browser workflow; model collections are in **Settings → Providers**. See [setup and detailed limits](WORKBENCH-EXTENSIONS.md) and [validation](VALIDATION.md).

Local acceptance includes 152 passing backend tests (three platform-specific skips), 16 full GUI/website scenarios and an additional real MediaRecorder/permission test using Chromium's synthetic audio device. Hosted bot delivery, hosted STT/provider compatibility, physical microphone quality and a second real OAuth account's refresh/expiry lifecycle remain unvalidated. Local usage is not provider billing or SuperGrok quota. Native auxiliary requests may select other models according to engine configuration.

Windows remains an unsigned alpha; preserve the adjacent `Grok Desktop Data` folder when updating. Linux packages remain experimental. Both Mac architectures remain **UNTESTED until volunteer desktop validation**. Windows application automation/OCR remains Windows-specific. Platform publication uses exact accepted CI artifacts from one source commit, with per-package checksums/manifests and release provenance.
