import type { State, Thread } from '../shared/types';
export default function TaskBoard({
  state,
  select,
  close,
}: {
  state: State;
  select: (id: string) => void;
  close: () => void;
}) {
  const rows = state.threads.filter(
    (t) => !t.archived && !state.projects.find((p) => p.id === t.projectId)?.hidden,
  );
  const group = (t: Thread) =>
    ['approval', 'error', 'interrupted'].includes(t.status)
      ? 'Needs attention'
      : ['running', 'connecting'].includes(t.status)
        ? 'Working'
        : 'Ready / completed';
  return (
    <div className="modal-backdrop">
      <section
        className="modal workflow-modal"
        role="dialog"
        aria-modal="true"
        aria-label="Chat task board"
      >
        <div className="modal-header">
          <h2>Chat task board</h2>
          <button onClick={close}>Close</button>
        </div>
        <div className="task-board">
          {['Needs attention', 'Working', 'Ready / completed'].map((column) => (
            <section key={column}>
              <h3>{column}</h3>
              {rows
                .filter((t) => group(t) === column)
                .map((t) => (
                  <button
                    className="task-card"
                    key={t.id}
                    onClick={() => {
                      select(t.id);
                      close();
                    }}
                  >
                    <strong>{t.title}</strong>
                    <span>
                      {state.projects.find((p) => p.id === t.projectId)?.name} · {t.status}
                    </span>
                    {!!t.queue?.length && <small>{t.queue.length} queued prompts</small>}
                    {t.readState?.firstUnread && <small>Unread result</small>}
                  </button>
                ))}
              {!rows.some((t) => group(t) === column) && <p>No chats</p>}
            </section>
          ))}
        </div>
      </section>
    </div>
  );
}
