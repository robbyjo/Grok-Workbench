# Grok Workbench 0.9.2 alpha

This update expands chat-context attachments while retaining embedded **Grok Build 1.0.45**, source revision `2bdd1d6a6369de0e8c68132ea4539e9abd9e14a8`, binding 0.6.0. Existing desktop profiles/history and native storage formats are unchanged.

- **Up to ten reference chats:** select and preview context from as many as ten other chats. The picker shows the new limit and rejects an eleventh selection.
- **Fair context allocation:** the complete attached reference context, including labels and the quotation wrapper, stays within 14,000 characters. Excerpt space is divided across selected chats, up to 4,500 characters each, so later selections contribute too. More chats mean shorter excerpts; truncation is recorded explicitly.
- **Scrollable picker:** the expanded reference panel scrolls so the composer and Send control remain accessible with ten selections.

Open **Reference chats** above the composer, choose chats and scopes, then use **Preview reference context** before sending. Archived/hidden/self/duplicate reference checks and ordinary agent permissions remain in place. See [setup and limits](WORKBENCH-EXTENSIONS.md).

Focused local acceptance passed ten backend tests and the embedded-engine GUI scenario, including ten selections, disabling an eleventh, preview content from every selected chat, removal/re-enabling and composer visibility. Publication additionally requires the existing platform CI and exact-tested-artifact gates.

Windows remains an unsigned alpha; preserve the adjacent `Grok Desktop Data` folder when updating. Linux packages remain experimental. Both Mac desktop builds remain **UNTESTED until volunteer validation**. The existing 0.9.1 updater can discover this standard three-part version. Hosted bot/STT/provider compatibility, physical microphone quality and external OAuth lifecycle limits are unchanged.
