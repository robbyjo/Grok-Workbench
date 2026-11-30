import { test, expect, _electron as electron } from '@playwright/test';
import { mkdtemp, mkdir, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { createServer } from 'node:http';

test(
  'chat context, multiple native provider models, dictation draft, local Design Mode and saved accounts',
  { timeout: 180000 },
  async () => {
    await mkdir('.test-data', { recursive: true });
    const root = await mkdtemp(resolve('.test-data/extensions-ui-')),
      project = join(root, 'project');
    await mkdir(project);
    const now = new Date().toISOString(),
      calls: any[] = [];
    let transcripts = 0;
    const server = createServer(async (req, res) => {
      if (req.url === '/preview') {
        res
          .writeHead(200, { 'Content-Type': 'text/html' })
          .end(
            '<!doctype html><h1 style="color:blue">DESIGN_TARGET</h1><input type="password" value="never-select"><p>Local preview</p>',
          );
        return;
      }
      if (req.url === '/v1/audio/transcriptions') {
        let length = 0;
        for await (const part of req) length += part.length;
        expect(length).toBeGreaterThan(0);
        transcripts++;
        res.writeHead(200, { 'Content-Type': 'application/json' }).end('{"text":"VOICE_DRAFT_OK"}');
        return;
      }
      if (req.url !== '/v1/chat/completions') {
        res.writeHead(200, { 'Content-Type': 'application/json' }).end('{"data":[]}');
        return;
      }
      let raw = '';
      for await (const c of req) raw += c;
      const body = JSON.parse(raw);
      calls.push(body);
      res.writeHead(200, { 'Content-Type': 'text/event-stream' });
      for (const choice of [
        { delta: { role: 'assistant', content: 'EXTENSION_TURN_OK' }, finish_reason: null },
        { delta: {}, finish_reason: 'stop' },
      ])
        res.write(
          'data: ' +
            JSON.stringify({
              id: 'fixture',
              object: 'chat.completion.chunk',
              created: 1,
              model: body.model,
              choices: [{ index: 0, ...choice }],
            }) +
            '\n\n',
        );
      res.end('data: [DONE]\n\n');
    });
    await new Promise<void>((r) => server.listen(0, '127.0.0.1', r));
    const origin = `http://127.0.0.1:${(server.address() as any).port}`;
    await writeFile(
      join(root, 'state.json'),
      JSON.stringify({
        version: 1,
        projects: [{ id: 'p', name: 'Extensions fixture', path: project }],
        settings: { executable: 'embedded' },
        threads: [
          {
            id: 't',
            projectId: 'p',
            cwd: project,
            title: 'Active fixture',
            status: 'idle',
            archived: false,
            pinned: false,
            createdAt: now,
            updatedAt: now,
            entries: [],
          },
          {
            id: 'reference',
            projectId: 'p',
            cwd: project,
            title: 'Reference fixture',
            status: 'idle',
            archived: false,
            pinned: false,
            createdAt: now,
            updatedAt: now,
            entries: [{ id: 'ref-message', type: 'user', text: 'REFERENCE_CONTEXT_OK' }],
          },
          ...Array.from({ length: 10 }, (_, index) => ({
            id: `extra-reference-${index}`,
            projectId: 'p',
            cwd: project,
            title: `Extra reference ${index}`,
            status: 'idle',
            archived: false,
            pinned: false,
            createdAt: now,
            updatedAt: now,
            entries: [
              { id: `extra-entry-${index}`, type: 'user', text: `EXTRA_REFERENCE_${index}_OK` },
            ],
          })),
        ],
      }),
    );
    const launch = () =>
      electron.launch({
        ...(process.env.GROK_DESKTOP_TEST_EXE
          ? { executablePath: process.env.GROK_DESKTOP_TEST_EXE }
          : {}),
        args: process.env.GROK_DESKTOP_TEST_EXE ? [] : ['.'],
        cwd: resolve('.'),
        env: {
          ...process.env,
          GROK_DESKTOP_DATA_DIR: root,
          GROK_HOME: join(root, 'grok'),
          XAI_API_KEY: '',
          GROK_CODE_XAI_API_KEY: '',
          GROK_CONFIG: '',
          GROK_CONFIG_PATH: '',
          GROK_SUBAGENTS: '0',
        },
      });
    let app = await launch();
    try {
      let page = await app.firstWindow();
      const errors: string[] = [];
      page.on('pageerror', (e) => errors.push(e.message));
      await page.locator('.thread-row').filter({ hasText: 'Active fixture' }).click();
      await page.evaluate(() => window.desktop.call('auth:account'));
      const profile = await page.evaluate(async (baseUrl) => {
        const review = await window.desktop.call('providers:preview', {
          name: 'Model collection',
          baseUrl,
          model: 'first-model',
          contextWindow: 128000,
          backend: 'chat_completions',
          models: [
            { model: 'first-model', contextWindow: 128000 },
            { model: 'second-model', contextWindow: 128000 },
          ],
        });
        const rows = await window.desktop.call('providers:save', {
          token: review.token,
          confirmed: true,
          key: 'fixture-key',
          remember: false,
        });
        await window.desktop.call('providers:select', { id: 't', providerId: rows[0].id });
        return rows[0];
      }, origin + '/v1');
      await page.getByText('Reference chats (0/10)', { exact: true }).click();
      await page.getByLabel('Add reference chat').selectOption('reference');
      for (let index = 0; index < 9; index++)
        await page.getByLabel('Add reference chat').selectOption(`extra-reference-${index}`);
      await expect(page.getByText('Reference chats (10/10)', { exact: true })).toBeVisible();
      await expect(page.getByLabel('Add reference chat')).toBeDisabled();
      await expect(
        page.getByRole('button', { name: 'Send message', exact: true }),
      ).toBeInViewport();
      await page.getByRole('button', { name: 'Preview reference context', exact: true }).click();
      for (let index = 0; index < 9; index++)
        await expect(page.locator('.extension-preview')).toContainText(
          `EXTRA_REFERENCE_${index}_OK`,
        );
      for (let index = 0; index < 9; index++)
        await page
          .locator('.composer-extension .input-row')
          .filter({ hasText: `Extra reference ${index}` })
          .getByRole('button', { name: 'Remove reference', exact: true })
          .click();
      await expect(page.getByLabel('Add reference chat')).toBeEnabled();
      await page.getByRole('button', { name: 'Preview reference context', exact: true }).click();
      await expect(page.locator('.extension-preview')).toContainText('REFERENCE_CONTEXT_OK');
      await page.getByLabel('Message Grok', { exact: true }).fill('Use the attached context.');
      await page.getByRole('button', { name: 'Send message', exact: true }).click();
      await expect.poll(() => calls.length).toBeGreaterThan(0);
      await expect(page.locator('.message.assistant')).toContainText('EXTENSION_TURN_OK');
      await expect
        .poll(
          () =>
            page.evaluate(
              async () =>
                (await window.desktop.call('state')).threads.find((t: any) => t.id === 't').status,
            ),
          { timeout: 30000 },
        )
        .toBe('idle');
      await expect(page.locator('.status-label')).toContainText('Ready');
      await expect(page.getByLabel('Message Grok', { exact: true })).toHaveValue('');
      expect(JSON.stringify(calls[0].messages)).toContain('REFERENCE_CONTEXT_OK');
      expect(
        calls.some(
          (c) =>
            c.model === 'first-model' &&
            JSON.stringify(c.messages).includes('REFERENCE_CONTEXT_OK'),
        ),
      ).toBe(true);
      await page.evaluate(() => window.desktop.call('agent:disconnect', { id: 't' }));
      await page.evaluate(async (value) => {
        await window.desktop.call('providers:model', { id: 't', model: value });
      }, profile.choices[1].id);
      await page.evaluate(() =>
        window.desktop.call('agent:prompt', { id: 't', text: 'Use the second model' }),
      );
      expect(calls.some((c) => c.model === 'second-model')).toBe(true);
      await page.getByRole('button', { name: 'Settings', exact: true }).click();
      await page.getByRole('tab', { name: 'Workbench extensions', exact: true }).click();
      await page.getByLabel('Transcription API base URL', { exact: true }).fill(origin + '/v1');
      await page.getByLabel('Transcription model', { exact: true }).fill('fixture-stt');
      await page.getByRole('button', { name: 'Save transcription endpoint', exact: true }).click();
      await expect(
        page.getByRole('button', { name: 'Save transcription endpoint', exact: true }),
      ).toBeEnabled();
      await page.getByRole('button', { name: 'Close settings', exact: true }).click();
      // Synthetic microphone exercises the recorder/upload/draft route without hardware or billing.
      await page.evaluate(() => {
        Object.defineProperty(navigator.mediaDevices, 'getUserMedia', {
          configurable: true,
          value: async () => ({ getTracks: () => [{ stop() {} }] }),
        });
        class Recorder {
          static isTypeSupported() {
            return true;
          }
          state = 'inactive';
          ondataavailable: any;
          onstop: any;
          onerror: any;
          constructor(_stream: any, _options: any) {}
          start() {
            this.state = 'recording';
          }
          stop() {
            this.state = 'inactive';
            this.ondataavailable?.({ data: new Blob(['fixture-audio']) });
            this.onstop?.();
          }
        }
        (window as any).MediaRecorder = Recorder;
      });
      const beforeVoice = calls.length;
      await page.getByRole('button', { name: 'Dictate', exact: true }).click();
      await page.getByRole('button', { name: 'Finish recording', exact: true }).click();
      await expect(page.getByLabel('Message Grok', { exact: true })).toHaveValue('VOICE_DRAFT_OK');
      expect(transcripts).toBe(1);
      expect(calls.length).toBe(beforeVoice);
      await page.getByLabel('Message Grok', { exact: true }).fill('');
      await page.evaluate(async (url) => {
        await window.desktop.call('desktop-workflows:grant', { id: 't', domains: ['browser'] });
        await window.desktop.call('desktop-workflows:browser', { id: 't', url });
        await window.desktop.call('design:mode', { id: 't', enabled: true });
      }, origin + '/preview');
      const preview = (await app.windows()).find((p) => p.url() === origin + '/preview')!;
      await preview.getByRole('heading', { name: 'DESIGN_TARGET', exact: true }).click();
      const selection = await page.evaluate(() => window.desktop.call('design:read', { id: 't' }));
      expect(selection.selection.selector).toBe('html > body > h1');
      expect(selection.selection.styles.color).toBe('rgb(0, 0, 255)');
      await expect
        .poll(() => preview.evaluate(() => typeof (window as any).desktop))
        .toBe('undefined');
      await page.evaluate(async (token) => {
        await window.desktop.call('design:send', {
          id: 't',
          token,
          note: 'Make this heading green',
          screenshot: true,
        });
      }, selection.token);
      expect(
        calls.some(
          (c) => c.model === 'second-model' && JSON.stringify(c.messages).includes('DESIGN_TARGET'),
        ),
      ).toBe(true);
      expect(calls.some((c) => JSON.stringify(c.messages).includes('image_url'))).toBe(true);
      await page.getByRole('button', { name: 'Task board', exact: true }).click();
      await expect(page.getByRole('dialog', { name: 'Chat task board' })).toBeVisible();
      await page.screenshot({ path: '.test-data/extensions-task-board.png' });
      await page
        .getByRole('dialog', { name: 'Chat task board' })
        .getByRole('button', { name: 'Close', exact: true })
        .click();
      await page.getByRole('button', { name: 'Settings', exact: true }).click();
      await page.getByRole('tab', { name: 'Workbench extensions', exact: true }).click();
      await page.getByLabel('New account name', { exact: true }).fill('Secondary account');
      await page.getByRole('button', { name: 'Add account profile', exact: true }).click();
      await expect(page.getByLabel('Active account profile')).toContainText('Secondary account');
      await page.screenshot({ path: '.test-data/extensions-settings.png' });
      const accounts = await page.evaluate(() => window.desktop.call('accounts:list'));
      await page.getByLabel('Active account profile').selectOption(accounts.profiles[1].id);
      await expect
        .poll(() => page.evaluate(async () => (await window.desktop.call('accounts:list')).active))
        .toBe(accounts.profiles[1].id);
      await page.getByLabel('Active account profile').selectOption('default');
      await expect
        .poll(() => page.evaluate(async () => (await window.desktop.call('accounts:list')).active))
        .toBe('default');
      expect(errors).toEqual([]);
      await app.close();
      app = await launch();
      page = await app.firstWindow();
      const persisted = await page.evaluate(async () => ({
        accounts: await window.desktop.call('accounts:list'),
        usage: await window.desktop.call('usage:history'),
        bridges: await window.desktop.call('messaging:list'),
      }));
      expect(persisted.accounts.profiles).toHaveLength(2);
      expect(persisted.usage.retained).toBe(3);
      expect(persisted.bridges).toHaveLength(0);
    } finally {
      await app.close().catch(() => {});
      server.closeAllConnections();
      await new Promise<void>((r) => server.close(() => r()));
    }
  },
);
