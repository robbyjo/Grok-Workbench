import type { History } from './history';
import type { LocalSecrets } from './local-secrets';
import type { Wire } from '../shared/types';
export class Dictation {
  private config: Wire;
  private controller?: AbortController;
  private armedUntil = 0;
  constructor(
    private history: History,
    private secrets: LocalSecrets,
    private request: typeof fetch = fetch,
  ) {
    this.config = history.value('dictation-settings') ?? {};
  }
  status() {
    return { ...this.config, hasKey: this.secrets.has('dictation'), busy: !!this.controller };
  }
  save(input: Wire) {
    if (this.controller) throw Error('Stop dictation before changing its endpoint.');
    const url = new URL(input.baseUrl);
    if (
      url.username ||
      url.password ||
      url.hash ||
      url.search ||
      !(
        url.protocol === 'https:' ||
        (url.protocol === 'http:' && ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname))
      )
    )
      throw Error('Use an HTTPS transcription endpoint, or HTTP loopback.');
    if (
      typeof input.model !== 'string' ||
      !input.model.trim() ||
      input.model.length > 120 ||
      /[\r\n\0]/.test(input.model)
    )
      throw Error('Enter a transcription model.');
    if (input.key) this.secrets.save('dictation', input.key, input.remember === true);
    this.config = { baseUrl: url.href.replace(/\/$/, ''), model: input.model.trim() };
    this.history.setValue('dictation-settings', this.config);
    return this.status();
  }
  arm() {
    if (!this.config.baseUrl)
      throw Error('Configure speech transcription in Settings → Workbench extensions first.');
    this.armedUntil = Date.now() + 15000;
  }
  microphoneAllowed() {
    return Date.now() < this.armedUntil;
  }
  stop() {
    this.armedUntil = 0;
    this.controller?.abort();
  }
  async transcribe(input: Wire) {
    if (this.controller) throw Error('A transcription is already running.');
    if (
      !this.config.baseUrl ||
      typeof input.data !== 'string' ||
      input.data.length > 14000000 ||
      !['audio/webm', 'audio/ogg', 'audio/mp4'].includes(input.mimeType)
    )
      throw Error('Invalid recording (maximum 10 MiB).');
    const bytes = Buffer.from(input.data, 'base64');
    if (!bytes.length || bytes.length > 10 * 1024 * 1024)
      throw Error('Recording must be between 1 byte and 10 MiB.');
    const controller = new AbortController();
    this.controller = controller;
    const timer = setTimeout(() => controller.abort(), 60000);
    try {
      const form = new FormData();
      form.set('model', this.config.model);
      form.set(
        'file',
        new Blob([bytes], { type: input.mimeType }),
        'recording.' +
          { 'audio/webm': 'webm', 'audio/ogg': 'ogg', 'audio/mp4': 'm4a' }[
            input.mimeType as string
          ],
      );
      const key = this.secrets.has('dictation') ? this.secrets.get('dictation') : undefined;
      const response = await this.request(this.config.baseUrl + '/audio/transcriptions', {
        method: 'POST',
        headers: key ? { Authorization: 'Bearer ' + key } : {},
        body: form,
        redirect: 'error',
        signal: controller.signal,
      });
      if (!response.ok)
        throw Error(
          `Transcription failed (HTTP ${response.status}); check endpoint, model and credential.`,
        );
      const raw = await boundedResponse(response, 100000);
      const value = JSON.parse(raw);
      if (typeof value.text !== 'string' || value.text.length > 50000)
        throw Error('Transcription response is invalid or too large.');
      return { text: value.text };
    } catch (e) {
      if (controller.signal.aborted) throw Error('Transcription stopped or timed out.');
      throw Error(
        e instanceof SyntaxError
          ? 'Transcription endpoint returned invalid JSON.'
          : (e as Error).message.replace(/https?:\/\/\S+/g, '[endpoint]'),
      );
    } finally {
      clearTimeout(timer);
      this.controller = undefined;
      this.armedUntil = 0;
    }
  }
}
export async function boundedResponse(response: Response, limit = 1024 * 1024) {
  if (!response.body) return '';
  const reader = response.body.getReader(),
    chunks: Uint8Array[] = [];
  let length = 0;
  try {
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      length += value.length;
      if (length > limit) throw Error('Service response exceeds the limit.');
      chunks.push(value);
    }
  } finally {
    await reader.cancel().catch(() => {});
    reader.releaseLock();
  }
  return Buffer.concat(chunks).toString('utf8');
}
