import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { Store } from '../electron/store';
import { ChatContext } from '../electron/chat-context';
import { UsageHistory } from '../electron/usage-history';
import { AccountProfiles } from '../electron/account-profiles';
import { LocalSecrets } from '../electron/local-secrets';
import { Dictation } from '../electron/dictation';
import { Messaging } from '../electron/messaging';
import { Providers } from '../electron/providers';
import { localPreviewURL } from '../electron/design-inspector';
const crypto = {
  isEncryptionAvailable: () => true,
  encryptString: (s: string) => Buffer.from(s).reverse(),
  decryptString: (b: Buffer) => Buffer.from(b).reverse().toString(),
};
test('Design Mode refuses public hosts that only resemble local development addresses', () => {
  for (const host of [
    'localhost',
    'preview.localhost',
    '127.0.0.1',
    '10.1.2.3',
    '192.168.1.5',
    '[::1]',
  ])
    assert.equal(localPreviewURL(new URL('http://' + host)), true);
  for (const host of [
    'localhost.example.com',
    '127.0.0.1.example.com',
    '192.168.1.5.example.com',
    'example.com',
    '172.32.0.1',
  ])
    assert.equal(localPreviewURL(new URL('http://' + host)), false);
});
function fixture() {
  const root = mkdtempSync(join(tmpdir(), 'wb-extensions-')),
    store = new Store(join(root, 'state.json'));
  const p = store.openProject(root, 'Fixture'),
    t = store.create(p.id, root);
  return { root, store, p, t, secrets: new LocalSecrets(join(root, 'secrets'), crypto) };
}
test('chat references use durable bounded excerpts, reject hidden/self/duplicate refs and never expand nested references', () => {
  const f = fixture();
  try {
    const other = f.store.create(f.p.id, f.root);
    for (let i = 0; i < 70; i++)
      other.entries.push({
        id: 'u' + i,
        type: i % 2 ? 'assistant' : 'user',
        text: 'message ' + i + ' [[chat:unexpanded]] ' + 'a'.repeat(2100),
      });
    f.store.flush();
    const context = new ChatContext(f.store);
    const result = context.expand(f.t.id, [{ id: other.id, scope: 'full' }]);
    assert.ok(result.text.length < 16000);
    assert.match(result.text, /unexpanded/);
    assert.equal(result.sources[0].truncated, true);
    assert.throws(() => context.expand(f.t.id, [{ id: f.t.id, scope: 'recent' }]), /unavailable/);
    assert.throws(
      () =>
        context.expand(f.t.id, [
          { id: other.id, scope: 'recent' },
          { id: other.id, scope: 'recent' },
        ]),
      /duplicate/,
    );
    other.archived = true;
    assert.throws(() => context.expand(f.t.id, [{ id: other.id, scope: 'recent' }]), /unavailable/);
  } finally {
    f.store.history.db.close();
  }
});
test('ten chat references share the complete context budget without starving later chats and reject eleven', () => {
  const f = fixture();
  try {
    const refs = Array.from({ length: 11 }, (_, index) => {
      const chat = f.store.create(f.p.id, f.root);
      chat.title = `Reference ${index} ` + 'title '.repeat(15);
      chat.entries.push({
        id: `entry-${index}`,
        type: 'user',
        text: `CHAT_MARKER_${index}_END ` + 'content '.repeat(600),
      });
      return { id: chat.id, scope: 'recent' };
    });
    f.store.flush();
    const context = new ChatContext(f.store);
    const result = context.expand(f.t.id, refs.slice(0, 10));
    assert.equal(result.sources.length, 10);
    assert.ok(result.text.length <= 14000);
    for (let index = 0; index < 10; index++) {
      assert.ok(result.text.includes(`CHAT_MARKER_${index}_END`));
      assert.equal(result.sources[index].truncated, true);
    }
    assert.throws(() => context.expand(f.t.id, refs), /up to 10/);
    assert.deepEqual(context.expand(f.t.id, []), { sources: [], text: '' });
    const single = context.expand(f.t.id, refs.slice(0, 1));
    assert.equal(single.sources[0].truncated, true);
    assert.ok(single.text.length <= 14000);
  } finally {
    f.store.history.db.close();
  }
});
test('usage ledger deduplicates turns and excludes cumulative or partial costs from known totals', () => {
  const f = fixture();
  try {
    const usage = new UsageHistory(f.store.history);
    usage.record('1', f.t.id, f.p.id, 'a', 'model', {
      _scope: 'turn',
      inputTokens: 20,
      outputTokens: 10,
      costUsdTicks: 1000,
    });
    usage.record('1', f.t.id, f.p.id, 'a', 'model', { _scope: 'turn', inputTokens: 500 });
    usage.record('2', f.t.id, f.p.id, 'a', 'model', {
      _scope: 'process',
      inputTokens: 4000,
      costUsdTicks: 9000,
    });
    usage.record('3', f.t.id, f.p.id, 'b', 'model', {
      _scope: 'turn',
      inputTokens: 5,
      outputTokens: 2,
      costUsdTicks: 8000,
      costIsPartial: true,
    });
    const report = usage.report();
    assert.equal(report.retained, 3);
    assert.equal(report.days[0].input, 25);
    assert.equal(report.days[0].costTicks, 1000);
    assert.equal(report.days[0].unknownCosts, 2);
    assert.equal(new UsageHistory(f.store.history).report().retained, 3);
    usage.clear();
    assert.equal(usage.report().retained, 0);
  } finally {
    f.store.history.db.close();
  }
});
test('named accounts isolate native homes and share configuration without copying OAuth or session files', () => {
  const f = fixture();
  try {
    const original = join(f.root, 'original');
    mkdirSync(original);
    writeFileSync(join(original, 'config.toml'), '# config\n');
    writeFileSync(join(original, 'auth.json'), 'secret-original');
    const profiles = new AccountProfiles(join(f.root, 'accounts'), f.store.history, () => original);
    const list = profiles.add('Second');
    profiles.select(list.profiles[1].id);
    const env = profiles.environment({ X: 'preserved' });
    assert.equal(env.X, 'preserved');
    assert.notEqual(env.GROK_HOME, original);
    assert.equal(readFileSync(join(env.GROK_HOME!, 'config.toml'), 'utf8'), '# config\n');
    assert.throws(() => readFileSync(join(env.GROK_HOME!, 'auth.json')));
    assert.equal(
      new AccountProfiles(join(f.root, 'accounts'), f.store.history, () => original).active,
      profiles.active,
    );
    assert.throws(() => profiles.select('../escape'), /unavailable/);
  } finally {
    f.store.history.db.close();
  }
});
test('multi-model provider profiles retain shared credentials and route each native model ID exactly', async () => {
  const f = fixture();
  try {
    const home = join(f.root, 'grok');
    mkdirSync(home);
    const providers = new Providers(join(f.root, 'keys'), f.store.history, () => home, crypto);
    const preview = await providers.preview({
      name: 'Multi',
      baseUrl: 'http://localhost:1234/v1',
      model: 'first',
      contextWindow: 32000,
      backend: 'chat_completions',
      models: [
        { model: 'first', contextWindow: 32000 },
        { model: 'second', contextWindow: 64000 },
      ],
    });
    await providers.save({
      token: preview.token,
      confirmed: true,
      key: 'shared-secret',
      remember: false,
    });
    const row = providers.list()[0];
    assert.equal(row.choices.length, 2);
    assert.equal(providers.modelSelection(row.choices[1].id), row.id);
    const env = providers.environment({}, row.id, row.choices[1].id);
    assert.equal(JSON.parse(env.GROK_CONFIG!).models.default, row.choices[1].id);
    const config = readFileSync(join(home, 'config.toml'), 'utf8');
    assert.match(config, /model = "second"/);
    assert.ok(!config.includes('shared-secret'));
    assert.throws(() => providers.environment({}, row.id, 'invented'), /unavailable/);
    await assert.rejects(
      providers.preview({
        ...row,
        models: [
          { model: 'first', contextWindow: 32000 },
          { model: 'first', contextWindow: 32000 },
        ],
      }),
      /unique/,
    );
  } finally {
    f.store.history.db.close();
  }
});
test('dictation uploads multipart audio only to the configured endpoint and preserves cancellation and limits', async () => {
  const f = fixture();
  let calls = 0;
  try {
    const dictation = new Dictation(f.store.history, f.secrets, async (url, init) => {
      calls++;
      assert.equal(url, 'http://127.0.0.1:1234/v1/audio/transcriptions');
      assert.equal((init?.headers as any).Authorization, 'Bearer voice-key');
      assert.equal((init?.body as FormData).get('model'), 'fixture-stt');
      return Response.json({ text: 'Reviewed dictation' });
    });
    assert.throws(() => dictation.arm(), /Configure/);
    dictation.save({
      baseUrl: 'http://127.0.0.1:1234/v1',
      model: 'fixture-stt',
      key: 'voice-key',
      remember: false,
    });
    dictation.arm();
    assert.equal(dictation.microphoneAllowed(), true);
    assert.deepEqual(
      await dictation.transcribe({
        data: Buffer.from('audio-fixture').toString('base64'),
        mimeType: 'audio/webm',
      }),
      { text: 'Reviewed dictation' },
    );
    assert.equal(calls, 1);
    assert.equal(dictation.microphoneAllowed(), false);
    assert.throws(
      () => dictation.save({ baseUrl: 'http://remote.invalid/v1', model: 'bad' }),
      /HTTPS/,
    );
    await assert.rejects(dictation.transcribe({ data: '', mimeType: 'audio/webm' }), /Recording/);
    assert.equal(JSON.stringify(dictation.status()).includes('voice-key'), false);
    const aborting = new Dictation(
      f.store.history,
      f.secrets,
      async (_url, init) =>
        new Promise((_resolve, reject) =>
          init!.signal!.addEventListener('abort', () => reject(Error('aborted'))),
        ),
    );
    const pending = aborting.transcribe({ data: 'YWJj', mimeType: 'audio/webm' });
    aborting.stop();
    await assert.rejects(pending, /stopped/);
  } finally {
    f.store.history.db.close();
  }
});
test('Telegram bridge baselines history, filters senders, claims before dispatch and remains stoppable during a turn', async () => {
  const f = fixture();
  const sent: string[] = [],
    cancelled: string[] = [],
    posts: any[] = [];
  let messages: any[] = [
      {
        update_id: 1,
        message: { chat: { id: 10 }, from: { id: 20 }, text: '/ask old', date: Date.now() / 1000 },
      },
    ],
    finish: () => void = () => {};
  const bridge = new Messaging(
    f.store,
    f.secrets,
    async (id, text) => {
      sent.push(text);
      await new Promise<void>((resolve) => (finish = resolve));
      f.store.thread(id).entries.push({ id: 'answer', type: 'assistant', text: 'COMPLETE' });
    },
    (id) => cancelled.push(id),
    async (url, init) => {
      const body = JSON.parse(String(init?.body));
      if (String(url).endsWith('sendMessage')) {
        posts.push(body);
        return Response.json({ ok: true, result: {} });
      }
      return Response.json({
        ok: true,
        result: messages.filter(
          (m) => body.offset === -1 || !body.offset || m.update_id >= body.offset,
        ),
      });
    },
  );
  try {
    const row = bridge.save({
      kind: 'telegram',
      channel: '10',
      user: '20',
      threadId: f.t.id,
      token: '123:fixture-token',
      control: true,
      publish: true,
    })[0];
    await bridge.start(row.id);
    assert.deepEqual(sent, []);
    messages = [
      {
        update_id: 2,
        message: {
          chat: { id: 10 },
          from: { id: 99 },
          text: '/ask unauthorized',
          date: Date.now() / 1000,
        },
      },
      {
        update_id: 3,
        message: {
          chat: { id: 10 },
          from: { id: 20 },
          text: '/ask current',
          date: Date.now() / 1000,
        },
      },
    ];
    await bridge.tick();
    assert.deepEqual(sent, ['current']);
    messages = [
      {
        update_id: 4,
        message: { chat: { id: 10 }, from: { id: 20 }, text: '/stop', date: Date.now() / 1000 },
      },
    ];
    await bridge.tick();
    assert.deepEqual(cancelled, [f.t.id]);
    assert.equal(posts[0].text, 'Stop requested.');
    finish();
    await new Promise((resolve) => setImmediate(resolve));
    assert.equal(posts[1].text, 'COMPLETE');
    await bridge.tick();
    assert.equal(sent.length, 1);
    assert.equal(JSON.stringify(bridge.list()).includes('fixture-token'), false);
    assert.equal(
      new Messaging(
        f.store,
        f.secrets,
        async () => {},
        () => {},
      ).list()[0].running,
      false,
    );
  } finally {
    finish();
    bridge.stop();
    f.store.history.db.close();
  }
});
for (const kind of ['discord', 'slack'] as const)
  test(`${kind} bridge uses service-specific polling, bot authorization and mention-safe replies`, async () => {
    const f = fixture();
    let baseline = true;
    const posts: any[] = [];
    const bridge = new Messaging(
      f.store,
      f.secrets,
      async () => {},
      () => {},
      async (url, init) => {
        assert.equal(
          (init?.headers as any).Authorization,
          (kind === 'discord' ? 'Bot ' : 'Bearer ') + 'fixture-key',
        );
        if (init?.method === 'POST') {
          posts.push(JSON.parse(String(init.body)));
          return Response.json(kind === 'discord' ? {} : { ok: true });
        }
        const item =
          kind === 'discord'
            ? {
                id: baseline ? '1' : '2',
                author: { id: 'sender' },
                content: '/status',
                timestamp: new Date().toISOString(),
              }
            : { ts: baseline ? '1' : String(Date.now() / 1000), user: 'sender', text: '/status' };
        return Response.json(kind === 'discord' ? [item] : { ok: true, messages: [item] });
      },
    );
    try {
      const row = bridge.save({
        kind,
        channel: 'channel',
        user: 'sender',
        threadId: f.t.id,
        token: 'fixture-key',
        publish: true,
      })[0];
      await bridge.start(row.id);
      baseline = false;
      await bridge.tick();
      assert.equal(posts.length, 1);
      if (kind === 'discord') assert.deepEqual(posts[0].allowed_mentions, { parse: [] });
      else assert.equal(posts[0].parse, 'none');
    } finally {
      bridge.stop();
      f.store.history.db.close();
    }
  });
