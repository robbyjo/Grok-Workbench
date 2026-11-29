import { randomUUID } from 'node:crypto';
import type { Store } from './store';
import type { Wire } from '../shared/types';
import type { LocalSecrets } from './local-secrets';
import { boundedResponse } from './dictation';
export interface Bridge {
  id: string;
  kind: 'telegram' | 'discord' | 'slack';
  channel: string;
  user: string;
  threadId: string;
  control: boolean;
  publish: boolean;
  cursor?: string;
  error?: string;
}
function newer(id: string, old: string | undefined) {
  if (!/^\d+(\.\d{1,9})?$/.test(id) || (old && !/^\d+(\.\d{1,9})?$/.test(old))) return false;
  const rank = (value: string) => {
    const [whole, part = ''] = value.split('.');
    return BigInt(whole) * 1000000000n + BigInt(part.padEnd(9, '0'));
  };
  return !old || rank(id) > rank(old);
}
/** Pull-only bot adapters; no public listener. Explicit channel + sender + desktop chat binding. */
export class Messaging {
  private rows: Bridge[];
  private running = new Set<string>();
  private timer?: NodeJS.Timeout;
  private busy = false;
  private inflight = new Set<string>();
  private generation = 0;
  private controllers = new Set<AbortController>();
  constructor(
    private store: Store,
    private secrets: LocalSecrets,
    private send: (id: string, text: string) => Promise<unknown>,
    private cancel: (id: string) => unknown,
    private request: typeof fetch = fetch,
  ) {
    this.rows = store.history.value('messaging-bridges') ?? [];
  }
  list() {
    return this.rows.map((r) => ({
      ...r,
      running: this.running.has(r.id),
      hasKey: this.secrets.has('bridge-' + r.id),
    }));
  }
  save(input: Wire) {
    if (
      !['telegram', 'discord', 'slack'].includes(input.kind) ||
      typeof input.channel !== 'string' ||
      !/^[-\w]{1,100}$/.test(input.channel) ||
      typeof input.user !== 'string' ||
      !/^[-\w]{1,100}$/.test(input.user)
    )
      throw Error('Choose a service, channel/chat ID and allowed sender ID.');
    const thread = this.store.thread(input.threadId);
    if (thread.archived || this.store.project(thread.projectId).hidden)
      throw Error('Restore the bound chat first.');
    const old = input.id ? this.rows.find((r) => r.id === input.id) : undefined;
    if (input.id && !old) throw Error('Bridge unavailable.');
    if (!old && this.rows.length >= 10) throw Error('Bridge limit reached (10).');
    const row: Bridge = {
      id: old?.id ?? randomUUID(),
      kind: input.kind,
      channel: input.channel,
      user: input.user,
      threadId: thread.id,
      control: input.control === true,
      publish: input.publish === true,
    };
    this.stop();
    if (input.token) this.secrets.save('bridge-' + row.id, input.token, input.remember === true);
    else if (!this.secrets.has('bridge-' + row.id)) throw Error('Enter the bot token.');
    this.rows = [...this.rows.filter((r) => r.id !== row.id), row];
    this.persist();
    return this.list();
  }
  private persist() {
    this.store.history.setValue('messaging-bridges', this.rows);
  }
  private storageFault() {
    this.stop();
    this.store.storageError =
      'Messaging state could not be saved. Restart after preserving and inspecting the profile.';
    this.store.storageFault();
  }
  async start(id: string) {
    const row = this.rows.find((r) => r.id === id);
    if (!row) throw Error('Bridge unavailable.');
    if (this.running.has(id)) return this.list();
    const generation = this.generation;
    this.secrets.get('bridge-' + id);
    // Baseline first: messages already present never become new commands.
    await this.poll(row, true, generation);
    if (generation !== this.generation) throw Error('Bridge start was stopped.');
    this.running.add(id);
    this.timer ??= setInterval(() => void this.tick().catch(() => this.storageFault()), 60000);
    this.timer.unref();
    return this.list();
  }
  stop(id?: string) {
    this.generation++;
    if (id) this.running.delete(id);
    else this.running.clear();
    for (const c of this.controllers) c.abort();
    if (!this.running.size) {
      clearInterval(this.timer);
      this.timer = undefined;
    }
    return this.list();
  }
  remove(id: string) {
    this.stop(id);
    this.rows = this.rows.filter((r) => r.id !== id);
    this.persist();
    this.secrets.forget('bridge-' + id);
    return this.list();
  }
  async api(row: Bridge, path: string, body?: Wire): Promise<Wire> {
    const key = this.secrets.get('bridge-' + row.id);
    if (row.kind === 'telegram' && !/^[0-9]+:[A-Za-z0-9_-]+$/.test(key))
      throw Error('Telegram bot token format is invalid.');
    const base =
      row.kind === 'telegram'
        ? `https://api.telegram.org/bot${key}/`
        : row.kind === 'discord'
          ? 'https://discord.com/api/v10/'
          : 'https://slack.com/api/';
    const controller = new AbortController();
    this.controllers.add(controller);
    const timer = setTimeout(() => controller.abort(), 20000);
    try {
      const response = await this.request(base + path, {
        method: body ? 'POST' : 'GET',
        headers: {
          ...(row.kind === 'telegram'
            ? {}
            : { Authorization: (row.kind === 'discord' ? 'Bot ' : 'Bearer ') + key }),
          ...(body ? { 'Content-Type': 'application/json' } : {}),
        },
        body: body ? JSON.stringify(body) : undefined,
        redirect: 'error',
        signal: controller.signal,
      });
      if (!response.ok) throw Error(`Messaging service returned HTTP ${response.status}.`);
      const data = JSON.parse(await boundedResponse(response));
      if (data.ok === false)
        throw Error(
          'Messaging service refused the request. Check bot scopes and channel membership.',
        );
      return data;
    } catch {
      throw Error(
        'Messaging request failed. Check token, scopes, channel access and service rate limits.',
      );
    } finally {
      clearTimeout(timer);
      this.controllers.delete(controller);
    }
  }
  async tick() {
    if (this.busy) return;
    this.busy = true;
    const generation = this.generation;
    try {
      for (const row of this.rows.filter((r) => this.running.has(r.id))) {
        try {
          await this.poll(row, false, generation);
          delete row.error;
        } catch {
          row.error = 'Polling or delivery failed. Stop/start to re-baseline before retrying.';
          this.running.delete(row.id);
        }
        this.persist();
      }
    } finally {
      this.busy = false;
    }
  }
  private async poll(row: Bridge, baseline: boolean, generation: number) {
    const old = row.cursor;
    let messages: Wire[] = [];
    if (row.kind === 'telegram') {
      const data = await this.api(row, 'getUpdates', {
        offset: baseline ? -1 : old ? Number(old) + 1 : undefined,
        limit: 100,
        timeout: 0,
        allowed_updates: ['message'],
      });
      messages = (data.result ?? []).map((x: Wire) => ({
        id: String(x.update_id),
        channel: String(x.message?.chat?.id),
        user: String(x.message?.from?.id),
        text: x.message?.text,
        bot: x.message?.from?.is_bot,
        date: x.message?.date,
      }));
    } else if (row.kind === 'discord') {
      const data = await this.api(
        row,
        `channels/${encodeURIComponent(row.channel)}/messages?limit=100${old && !baseline ? '&after=' + encodeURIComponent(old) : ''}`,
      );
      if (!Array.isArray(data)) throw Error('Invalid Discord response.');
      messages = [...data].reverse().map((x) => ({
        id: x.id,
        channel: row.channel,
        user: x.author?.id,
        text: x.content,
        bot: x.author?.bot,
        date: Date.parse(x.timestamp) / 1000,
      }));
    } else {
      const data = await this.api(
        row,
        `conversations.history?channel=${encodeURIComponent(row.channel)}&limit=15${old && !baseline ? '&oldest=' + encodeURIComponent(old) : ''}`,
      );
      if (data.has_more && !baseline)
        throw Error('Slack backlog exceeds one page; restart to re-baseline.');
      messages = [...(data.messages ?? [])].reverse().map((x) => ({
        id: x.ts,
        channel: row.channel,
        user: x.user,
        text: x.text,
        bot: !!x.bot_id || !!x.subtype,
        date: Number(x.ts),
      }));
    }
    // Bounded newest window. Do not silently execute a potentially truncated backlog.
    if (!baseline && messages.length >= 100) throw Error('Messaging backlog exceeds the limit.');
    for (const msg of messages) {
      if (generation !== this.generation) return;
      if (!newer(String(msg.id), row.cursor)) continue;
      row.cursor = String(msg.id);
      this.persist(); // Claim before side effects; uncertain outcomes are never replayed.
      if (
        baseline ||
        msg.bot ||
        msg.channel !== row.channel ||
        msg.user !== row.user ||
        typeof msg.text !== 'string' ||
        msg.text.length > 20000 ||
        !Number.isFinite(msg.date) ||
        Date.now() / 1000 - msg.date > 300
      )
        continue;
      const thread = this.store.thread(row.threadId);
      if (thread.archived || this.store.project(thread.projectId).hidden)
        throw Error('Bound chat unavailable.');
      let reply = '';
      if (msg.text.trim() === '/status') reply = `${thread.title}: ${thread.status}`;
      else if (msg.text.trim() === '/stop' && row.control) {
        this.cancel(thread.id);
        reply = 'Stop requested.';
      } else if (msg.text.startsWith('/ask ') && row.control) {
        if (this.inflight.has(row.id)) {
          reply = 'The bound chat already has a messaging turn. Check /status or /stop.';
        } else {
          this.inflight.add(row.id);
          void this.send(thread.id, msg.text.slice(5))
            .then(async () => {
              if (generation !== this.generation) return;
              const result =
                thread.status === 'idle'
                  ? (thread.entries.filter((e) => e.type === 'assistant').at(-1)?.text ??
                    'Turn completed.')
                  : `Turn ended: ${thread.status}. Check desktop approvals and errors.`;
              if (row.publish) await this.publish(row, result.slice(0, 1800));
            })
            .catch(() => {
              row.error =
                'Prompt or reply delivery failed; inspect the desktop chat before sending again.';
              try {
                this.persist();
              } catch {
                this.storageFault();
              }
            })
            .finally(() => this.inflight.delete(row.id));
          continue;
        }
      } else continue;
      if (row.publish && generation === this.generation)
        await this.publish(row, reply.slice(0, 1800));
    }
  }
  private publish(row: Bridge, text: string) {
    if (row.kind === 'telegram')
      return this.api(row, 'sendMessage', { chat_id: row.channel, text });
    if (row.kind === 'discord')
      return this.api(row, `channels/${row.channel}/messages`, {
        content: text,
        allowed_mentions: { parse: [] },
      });
    return this.api(row, 'chat.postMessage', {
      channel: row.channel,
      text,
      unfurl_links: false,
      unfurl_media: false,
      parse: 'none',
    });
  }
}
