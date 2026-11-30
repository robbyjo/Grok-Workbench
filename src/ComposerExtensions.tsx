import { useEffect, useRef, useState } from 'react';
import type { Wire } from '../shared/types';
import { CHAT_REFERENCE_LIMIT } from '../shared/chat-context';
export function ChatReferences({
  id,
  value,
  changed,
  disabled,
}: {
  id: string;
  value: Wire[];
  changed: (v: Wire[]) => void;
  disabled: boolean;
}) {
  const [rows, setRows] = useState<Wire[]>([]),
    [error, setError] = useState(''),
    [preview, setPreview] = useState('');
  const refresh = () =>
    void window.desktop
      .call<Wire[]>('chats:references', { id })
      .then(setRows)
      .catch((e) => setError(String(e)));
  useEffect(refresh, [id]);
  return (
    <details
      className="composer-extension"
      onToggle={(e) => {
        if (e.currentTarget.open) refresh();
      }}
    >
      <summary>
        Reference chats ({value.length}/{CHAT_REFERENCE_LIMIT})
      </summary>
      <p>
        Choose conversation excerpts to send with your next message. References can cross projects;
        review their contents before sending.
      </p>
      <select
        aria-label="Add reference chat"
        disabled={disabled || value.length >= CHAT_REFERENCE_LIMIT}
        value=""
        onChange={(e) => {
          changed([...value, { id: e.target.value, scope: 'recent' }]);
          setPreview('');
        }}
      >
        <option value="">Choose a chat</option>
        {rows
          .filter((r) => !value.some((v) => v.id === r.id))
          .map((r) => (
            <option key={r.id} value={r.id}>
              {r.project} / {r.title}
            </option>
          ))}
      </select>
      {value.map((ref) => (
        <div className="input-row" key={ref.id}>
          <span>{rows.find((r) => r.id === ref.id)?.title ?? ref.id}</span>
          <select
            aria-label={'Reference scope ' + ref.id}
            disabled={disabled}
            value={ref.scope}
            onChange={(e) => {
              changed(value.map((r) => (r.id === ref.id ? { ...r, scope: e.target.value } : r)));
              setPreview('');
            }}
          >
            <option value="recent">Recent messages</option>
            <option value="user">User messages</option>
            <option value="full">Extended excerpt</option>
          </select>
          <button
            disabled={disabled}
            onClick={() => {
              changed(value.filter((r) => r.id !== ref.id));
              setPreview('');
            }}
          >
            Remove reference
          </button>
        </div>
      ))}
      {!!value.length && (
        <button
          onClick={() =>
            void window.desktop
              .call('chats:context-preview', { id, references: value })
              .then((v) => setPreview(v.text))
              .catch((e) => setError(String(e)))
          }
        >
          Preview reference context
        </button>
      )}
      {preview && <pre className="extension-preview">{preview}</pre>}
      {error && <p role="alert">{error}</p>}
    </details>
  );
}
export function DictationButton({
  insert,
  disabled,
}: {
  insert: (text: string) => void;
  disabled: boolean;
}) {
  const [stage, setStage] = useState('idle'),
    [error, setError] = useState('');
  const recorder = useRef<MediaRecorder | undefined>(undefined),
    stream = useRef<MediaStream | undefined>(undefined),
    generation = useRef(0),
    timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const release = () => {
    clearTimeout(timer.current);
    stream.current?.getTracks().forEach((t) => t.stop());
    stream.current = undefined;
  };
  useEffect(
    () => () => {
      generation.current++;
      if (recorder.current?.state === 'recording') recorder.current.stop();
      release();
      void window.desktop.call('dictation:stop');
    },
    [],
  );
  async function start() {
    setError('');
    const current = ++generation.current;
    setStage('starting');
    try {
      await window.desktop.call('dictation:arm');
      const media = await navigator.mediaDevices.getUserMedia({ audio: true, video: false });
      if (current !== generation.current) {
        media.getTracks().forEach((t) => t.stop());
        return;
      }
      stream.current = media;
      const mime = ['audio/webm', 'audio/ogg', 'audio/mp4'].find((t) =>
        MediaRecorder.isTypeSupported(t),
      );
      if (!mime) throw Error('No supported recording format is available.');
      const capture = new MediaRecorder(media, { mimeType: mime }),
        chunks: Blob[] = [];
      recorder.current = capture;
      capture.ondataavailable = (e) => {
        if (e.data.size) chunks.push(e.data);
      };
      capture.onstop = () => {
        release();
        if (current !== generation.current) return;
        setStage('transcribing');
        void (async () => {
          const blob = new Blob(chunks, { type: mime });
          if (blob.size > 10 * 1024 * 1024) throw Error('Recording exceeds 10 MiB.');
          const data = await new Promise<string>((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = () => resolve(String(reader.result).split(',')[1]);
            reader.onerror = reject;
            reader.readAsDataURL(blob);
          });
          const result = await window.desktop.call('dictation:transcribe', {
            data,
            mimeType: mime,
          });
          if (current === generation.current) insert(result.text);
        })()
          .catch((e) => {
            if (current === generation.current) setError(String(e));
          })
          .finally(() => {
            if (current === generation.current) setStage('idle');
          });
      };
      capture.onerror = () => {
        generation.current++;
        release();
        setStage('idle');
        setError('Microphone recording failed.');
      };
      capture.start();
      timer.current = setTimeout(() => capture.state === 'recording' && capture.stop(), 60000);
      setStage('recording');
    } catch (e) {
      release();
      setStage('idle');
      setError(String(e));
    }
  }
  function cancel() {
    generation.current++;
    if (recorder.current?.state === 'recording') recorder.current.stop();
    release();
    void window.desktop.call('dictation:stop');
    setStage('idle');
  }
  useEffect(
    () =>
      window.desktop.onEvent((event) => {
        if (event.type === 'account') cancel();
      }),
    [],
  );
  return (
    <div className="dictation-control">
      {stage === 'idle' ? (
        <button disabled={disabled} onClick={() => void start()}>
          Dictate
        </button>
      ) : (
        <>
          <span role="status">
            {stage === 'recording'
              ? 'Recording (up to 60 seconds)'
              : stage === 'transcribing'
                ? 'Transcribing…'
                : 'Opening microphone…'}
          </span>
          {stage === 'recording' && (
            <button onClick={() => recorder.current?.stop()}>Finish recording</button>
          )}
          <button onClick={cancel}>Cancel dictation</button>
        </>
      )}
      {error && <p role="alert">{error}</p>}
    </div>
  );
}
