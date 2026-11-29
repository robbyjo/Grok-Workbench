import { useEffect, useState } from 'react';
import type { State, Wire } from '../shared/types';
export default function WorkbenchExtensions({ state }: { state: State }) {
  const [accounts, setAccounts] = useState<Wire>(),
    [usage, setUsage] = useState<Wire>(),
    [settings, setSettings] = useState<Wire>(),
    [bridges, setBridges] = useState<Wire[]>([]),
    [name, setName] = useState(''),
    [base, setBase] = useState('https://api.openai.com/v1'),
    [model, setModel] = useState('whisper-1'),
    [key, setKey] = useState(''),
    [remember, setRemember] = useState(false),
    [kind, setKind] = useState('telegram'),
    [channel, setChannel] = useState(''),
    [user, setUser] = useState(''),
    [chat, setChat] = useState(''),
    [token, setToken] = useState(''),
    [editBridge, setEditBridge] = useState<string>(),
    [usageDate, setUsageDate] = useState(''),
    [control, setControl] = useState(false),
    [publish, setPublish] = useState(false),
    [error, setError] = useState(''),
    [busy, setBusy] = useState(false);
  async function refresh() {
    const [a, u, s, b] = await Promise.all([
      window.desktop.call('accounts:list'),
      window.desktop.call('usage:history'),
      window.desktop.call('extensions:settings'),
      window.desktop.call('messaging:list'),
    ]);
    setAccounts(a);
    setUsage(u);
    setSettings(s);
    setBridges(b);
    if (s.dictation.baseUrl) {
      setBase(s.dictation.baseUrl);
      setModel(s.dictation.model);
    }
  }
  useEffect(() => {
    void refresh().catch((e) => setError(String(e)));
  }, []);
  async function run(method: string, args: Wire = {}) {
    setBusy(true);
    setError('');
    try {
      const result = await window.desktop.call(method, args);
      await refresh();
      return result;
    } catch (e) {
      setError(String(e));
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className="feature-settings extension-settings">
      <h3>Workbench extensions</h3>
      <fieldset>
        <legend>Background Director</legend>
        <label className="check-row">
          <input
            type="checkbox"
            checked={settings?.director ?? false}
            disabled={busy}
            onChange={(e) => void run('extensions:director', { enabled: e.target.checked })}
          />
          Allow the agent to start an isolated background coding worktree and run configured project
          test actions
        </label>
        <p>
          One managed task at a time. Results return to the originating chat. Applying changes
          requires review. Configure test actions in project settings.
        </p>
      </fieldset>
      <fieldset>
        <legend>Saved accounts</legend>
        <p>
          Each added account has a separate native sign-in home and xAI key storage. Custom provider
          profiles and configuration remain shared. Switching stops remote access and pauses
          schedules and PR watches. Existing chat text stays visible; sessions resume only in their
          own account.
        </p>
        <select
          aria-label="Active account profile"
          disabled={busy}
          value={accounts?.active ?? 'default'}
          onChange={(e) => void run('accounts:select', { accountId: e.target.value })}
        >
          {accounts?.profiles.map((a: Wire) => (
            <option key={a.id} value={a.id}>
              {a.name}
            </option>
          ))}
        </select>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void run('accounts:add', { name }).then((v) => {
              if (v) setName('');
            });
          }}
        >
          <label>
            New account name
            <input value={name} onChange={(e) => setName(e.target.value)} maxLength={80} required />
          </label>
          <button disabled={busy}>Add account profile</button>
        </form>
        <p>
          After selecting an account, use Settings → Account to sign in or save its xAI key. Sign-in
          tokens remain managed by Grok.
        </p>
      </fieldset>
      <fieldset>
        <legend>Speech transcription</legend>
        <p>
          Dictation sends microphone audio to the endpoint below and inserts the returned text into
          your draft for review. No automatic sending. Up to 60 seconds / 10 MiB per recording.
        </p>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void run('dictation:save', { baseUrl: base, model, key, remember }).then((v) => {
              if (v) setKey('');
            });
          }}
        >
          <label>
            Transcription API base URL
            <input
              type="url"
              aria-label="Transcription API base URL"
              value={base}
              onChange={(e) => setBase(e.target.value)}
              required
            />
          </label>
          <label>
            Transcription model
            <input
              aria-label="Transcription model"
              value={model}
              onChange={(e) => setModel(e.target.value)}
              required
            />
          </label>
          <label>
            Transcription key
            <input
              type="password"
              aria-label="Transcription key"
              autoComplete="new-password"
              value={key}
              onChange={(e) => setKey(e.target.value)}
              placeholder={
                settings?.dictation.hasKey
                  ? 'Leave blank to retain the key'
                  : 'Optional for a local service'
              }
            />
          </label>
          <label className="check-row">
            <input
              type="checkbox"
              checked={remember}
              onChange={(e) => setRemember(e.target.checked)}
            />
            Remember new credentials with system encryption (also applies to bot tokens below)
          </label>
          <button disabled={busy}>Save transcription endpoint</button>
        </form>
      </fieldset>
      <fieldset>
        <legend>Messaging bridges</legend>
        <p>
          Bind a dedicated bot to one channel, one sender and one desktop chat. Commands: /status,
          /ask your prompt, /stop. Start explicitly after each app restart. Polls once per minute;
          use desktop for approvals and questions.
        </p>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void run('messaging:save', {
              id: editBridge,
              kind,
              channel,
              user,
              threadId: chat,
              token,
              control,
              publish,
              remember,
            }).then((v) => {
              if (v) {
                setToken('');
                setEditBridge(undefined);
              }
            });
          }}
        >
          <label>
            Messaging service
            <select
              aria-label="Messaging service"
              value={kind}
              onChange={(e) => setKind(e.target.value)}
            >
              <option value="telegram">Telegram</option>
              <option value="discord">Discord</option>
              <option value="slack">Slack</option>
            </select>
          </label>
          <label>
            Channel or chat ID
            <input
              aria-label="Bridge channel ID"
              value={channel}
              onChange={(e) => setChannel(e.target.value)}
              required
            />
          </label>
          <label>
            Allowed sender ID
            <input
              aria-label="Bridge sender ID"
              value={user}
              onChange={(e) => setUser(e.target.value)}
              required
            />
          </label>
          <label>
            Desktop chat
            <select
              aria-label="Bridge desktop chat"
              value={chat}
              onChange={(e) => setChat(e.target.value)}
              required
            >
              <option value="">Choose a chat</option>
              {state.threads
                .filter(
                  (t) => !t.archived && !state.projects.find((p) => p.id === t.projectId)?.hidden,
                )
                .map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.title}
                  </option>
                ))}
            </select>
          </label>
          <label>
            Bot token
            <input
              type="password"
              aria-label="Bridge bot token"
              value={token}
              autoComplete="new-password"
              onChange={(e) => setToken(e.target.value)}
              required={!editBridge || !bridges.find((b) => b.id === editBridge)?.hasKey}
            />
          </label>
          <label className="check-row">
            <input
              type="checkbox"
              checked={control}
              onChange={(e) => setControl(e.target.checked)}
            />
            Allow this sender to submit prompts and stop turns
          </label>
          <label className="check-row">
            <input
              type="checkbox"
              checked={publish}
              onChange={(e) => setPublish(e.target.checked)}
            />
            Publish status and assistant replies to this channel
          </label>
          <button disabled={busy}>Save messaging bridge</button>
          {editBridge && (
            <button
              type="button"
              onClick={() => {
                setEditBridge(undefined);
                setToken('');
              }}
            >
              Cancel bridge editing
            </button>
          )}
        </form>
        {bridges.map((b) => (
          <article key={b.id}>
            <strong>
              {b.kind} · {b.channel}
            </strong>
            <p>
              {b.running ? 'Running' : 'Stopped'} · {b.control ? 'Control enabled' : 'Monitor only'}{' '}
              · {b.publish ? 'Replies enabled' : 'No outgoing messages'}
            </p>
            {b.error && <p role="alert">{b.error}</p>}
            <button
              disabled={busy}
              onClick={() => {
                setEditBridge(b.id);
                setKind(b.kind);
                setChannel(b.channel);
                setUser(b.user);
                setChat(b.threadId);
                setControl(b.control);
                setPublish(b.publish);
                setToken('');
              }}
            >
              Edit bridge
            </button>
            <button
              disabled={busy || b.running}
              onClick={() => void run('messaging:start', { bridgeId: b.id })}
            >
              Start bridge
            </button>
            <button
              disabled={busy || !b.running}
              onClick={() => void run('messaging:stop', { bridgeId: b.id })}
            >
              Stop bridge
            </button>
            <button
              disabled={busy}
              onClick={() => void run('messaging:remove', { bridgeId: b.id })}
            >
              Remove bridge
            </button>
          </article>
        ))}
      </fieldset>
      <fieldset>
        <legend>Usage history</legend>
        <p>
          UTC daily totals from reported per-turn counters. Unknown and partial values are listed
          separately. Retains up to 20,000 turns. {usage?.quota}
        </p>
        <button disabled={busy} onClick={() => void refresh()}>
          Refresh usage history
        </button>
        <div className="usage-calendar" aria-label="Recorded daily activity">
          {Array.from({ length: 365 }, (_, i) => {
            const date = new Date(Date.now() - (364 - i) * 86400000).toISOString().slice(0, 10),
              day = usage?.days.find((d: Wire) => d.date === date);
            return (
              <button
                key={date}
                title={`${date}: ${day?.turns ?? 0} locally recorded turns`}
                aria-label={`${date}: ${day?.turns ?? 0} locally recorded turns`}
                data-level={day ? Math.min(4, Math.ceil(Math.log2(day.turns + 1))) : 0}
                aria-pressed={usageDate === date}
                tabIndex={usageDate === date || (!usageDate && i === 364) ? 0 : -1}
                onKeyDown={(event) => {
                  const step =
                    event.key === 'ArrowLeft'
                      ? -1
                      : event.key === 'ArrowRight'
                        ? 1
                        : event.key === 'ArrowUp'
                          ? -7
                          : event.key === 'ArrowDown'
                            ? 7
                            : undefined;
                  if (step !== undefined) {
                    event.preventDefault();
                    event.currentTarget.parentElement
                      ?.querySelectorAll<HTMLButtonElement>('button')
                      [Math.max(0, Math.min(364, i + step))]?.focus();
                  }
                }}
                onClick={() => setUsageDate(usageDate === date ? '' : date)}
              />
            );
          })}
        </div>
        {usageDate && (
          <p>
            Showing {usageDate}. <button onClick={() => setUsageDate('')}>Show all dates</button>
          </p>
        )}
        <button
          disabled={busy}
          onClick={() => {
            if (
              window.confirm('Clear local usage history? Chats and account billing stay unchanged.')
            )
              void run('usage:clear');
          }}
        >
          Clear usage history
        </button>
        <div className="extension-table">
          <table>
            <thead>
              <tr>
                <th>UTC date</th>
                <th>Turns</th>
                <th>Known input / output</th>
                <th>Known cost</th>
                <th>Unknown tokens / costs</th>
              </tr>
            </thead>
            <tbody>
              {usage?.days
                .filter((d: Wire) => !usageDate || d.date === usageDate)
                .map((d: Wire) => (
                  <tr key={d.date}>
                    <td>{d.date}</td>
                    <td>{d.turns}</td>
                    <td>
                      {d.input} / {d.output}
                    </td>
                    <td>
                      {d.unknownCosts === d.turns
                        ? 'Unknown'
                        : '$' + (d.costTicks / 1e10).toFixed(4)}
                    </td>
                    <td>
                      {d.unknownTokens} / {d.unknownCosts}
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
        {!usage?.days.length && <p>No locally recorded turns yet.</p>}
        <details>
          <summary>Recent turns by account and model</summary>
          {usage?.recent.map((r: Wire) => (
            <p key={r.key}>
              {r.at} ·{' '}
              {accounts?.profiles.find((a: Wire) => a.id === r.accountId)?.name ?? r.accountId} ·{' '}
              {r.model} · {r.incomplete ? 'Incomplete token data' : 'Reported token data'}
            </p>
          ))}
        </details>
      </fieldset>
      {error && <p role="alert">{error}</p>}
    </section>
  );
}
