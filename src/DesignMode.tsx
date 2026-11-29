import { useState } from 'react';
import type { Wire } from '../shared/types';
export default function DesignMode({ id }: { id: string }) {
  const [review, setReview] = useState<Wire>(),
    [note, setNote] = useState(''),
    [shot, setShot] = useState(false),
    [busy, setBusy] = useState(false),
    [error, setError] = useState('');
  async function run(method: string, args: Wire = {}) {
    setBusy(true);
    setError('');
    try {
      return await window.desktop.call(method, { id, ...args });
    } catch (e) {
      setError(String(e));
    } finally {
      setBusy(false);
    }
  }
  return (
    <details className="design-mode">
      <summary>Visual Design Mode</summary>
      <p>
        Inspect a local development page. Enable selection, click an element in the task browser,
        then read and review it here.
      </p>
      <div className="input-row">
        <button disabled={busy} onClick={() => void run('design:mode', { enabled: true })}>
          Enable element selection
        </button>
        <button
          disabled={busy}
          onClick={() =>
            void run('design:mode', { enabled: false }).then(() => setReview(undefined))
          }
        >
          Disable element selection
        </button>
        <button disabled={busy} onClick={() => void run('design:read').then((v) => setReview(v))}>
          Read selected element
        </button>
      </div>
      {review && (
        <>
          <pre className="extension-preview">{JSON.stringify(review.selection, null, 2)}</pre>
          <label>
            Design instruction
            <textarea
              aria-label="Design instruction"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              maxLength={10000}
            />
          </label>
          <label className="check-row">
            <input type="checkbox" checked={shot} onChange={(e) => setShot(e.target.checked)} />
            Include a screenshot of the visible preview
          </label>
          <button
            disabled={busy || !note.trim()}
            onClick={() =>
              void run('design:send', { token: review.token, note, screenshot: shot }).then((v) => {
                if (v !== undefined) setReview(undefined);
              })
            }
          >
            Send design instruction to Grok
          </button>
        </>
      )}
      {error && <p role="alert">{error}</p>}
    </details>
  );
}
