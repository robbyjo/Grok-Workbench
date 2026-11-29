import { test, expect, _electron as electron } from '@playwright/test';
import { mkdtemp, mkdir } from 'node:fs/promises';
import { resolve, join } from 'node:path';
import { createServer } from 'node:http';
test('Chromium synthetic microphone follows desktop permission gating and real MediaRecorder upload', async () => {
  await mkdir('.test-data', { recursive: true });
  const root = await mkdtemp(resolve('.test-data/dictation-capture-'));
  let received = 0;
  const server = createServer(async (req, res) => {
    for await (const chunk of req) received += chunk.length;
    res
      .writeHead(200, { 'Content-Type': 'application/json' })
      .end('{"text":"NATIVE_MICROPHONE_CAPTURE_OK"}');
  });
  await new Promise<void>((r) => server.listen(0, '127.0.0.1', r));
  const app = await electron.launch({
    ...(process.env.GROK_DESKTOP_TEST_EXE
      ? { executablePath: process.env.GROK_DESKTOP_TEST_EXE }
      : {}),
    args: [
      ...(process.env.GROK_DESKTOP_TEST_EXE ? [] : ['.']),
      '--use-fake-device-for-media-stream',
    ],
    cwd: resolve('.'),
    env: {
      ...process.env,
      GROK_DESKTOP_DATA_DIR: root,
      GROK_HOME: join(root, 'grok'),
      XAI_API_KEY: '',
      GROK_CODE_XAI_API_KEY: '',
      GROK_CONFIG: '',
      GROK_CONFIG_PATH: '',
    },
  });
  try {
    const page = await app.firstWindow();
    await page.getByRole('button', { name: 'Dictate', exact: true }).waitFor();
    const denied = await page.evaluate(async () => {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        stream.getTracks().forEach((t) => t.stop());
        return false;
      } catch {
        return true;
      }
    });
    expect(denied).toBe(true);
    await page.evaluate(
      async (baseUrl) => window.desktop.call('dictation:save', { baseUrl, model: 'fixture' }),
      `http://127.0.0.1:${(server.address() as any).port}/v1`,
    );
    await page.getByRole('button', { name: 'Dictate', exact: true }).click();
    await page.getByRole('button', { name: 'Finish recording', exact: true }).click();
    await expect(page.getByLabel('Message Grok', { exact: true })).toHaveValue(
      'NATIVE_MICROPHONE_CAPTURE_OK',
    );
    expect(received).toBeGreaterThan(0);
    const videoDenied = await page.evaluate(async () => {
      await window.desktop.call('dictation:arm');
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ video: true });
        stream.getTracks().forEach((t) => t.stop());
        return false;
      } catch {
        return true;
      } finally {
        await window.desktop.call('dictation:stop');
      }
    });
    expect(videoDenied).toBe(true);
  } finally {
    await app.close();
    server.closeAllConnections();
    await new Promise<void>((r) => server.close(() => r()));
  }
});
