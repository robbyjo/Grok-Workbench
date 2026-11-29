import type { Store } from './store';
import type { TaskWorkflows } from './task-workflows';
import type { Actions } from './actions';
import type { Wire } from '../shared/types';
export class Director {
  readonly tools = [
    {
      name: 'workbench_background_task',
      description:
        'When Workbench Director mode is enabled, create one isolated coding worktree and run existing configured project test actions after the agent finishes. Read workbench_background_status for action IDs. Changes require desktop review before applying. No shared-tree writers or automatic publication.',
      inputSchema: {
        type: 'object',
        properties: {
          prompt: { type: 'string' },
          testActionIds: { type: 'array', items: { type: 'string' } },
        },
        required: ['prompt', 'testActionIds'],
        additionalProperties: false,
      },
    },
    {
      name: 'workbench_background_status',
      description:
        'Read this chat’s managed background task outcomes and configured project test action IDs. Running or queued work is not a completed result.',
      inputSchema: { type: 'object', properties: {}, additionalProperties: false },
    },
  ];
  constructor(
    private store: Store,
    private tasks: TaskWorkflows,
    private actions: Actions,
    private available: () => boolean,
  ) {}
  async invoke(id: string, name: string, input: Wire): Promise<Wire> {
    const thread = this.store.thread(id);
    if (name === 'workbench_background_status')
      return this.result({
        tasks: this.tasks.list(id).map((t) => ({
          id: t.id,
          threadId: t.threadId,
          status: t.status,
          error: t.error,
          tests: t.results?.map((r: Wire) => ({
            name: r.name,
            status: r.status,
            exitCode: r.exitCode,
          })),
        })),
        actions: this.actions
          .list(thread.projectId)
          .actions.map((a) => ({ id: a.id, name: a.name, directory: a.directory })),
      });
    if (name !== 'workbench_background_task') throw Error('Unknown Director tool.');
    if (!this.store.state.settings.director || this.tasks.owns(id) || !this.available())
      throw Error(
        'Enable Director mode in desktop settings. Nested or conflicting managed tasks are unavailable.',
      );
    if (thread.archived || this.store.project(thread.projectId).hidden)
      throw Error('Restore the source chat and project first.');
    const review = await this.tasks.preview(id, input.prompt, input.testActionIds);
    const created = await this.tasks.create(review.token);
    void this.tasks.run(created.id, created.prompt).catch(() => this.store.storageFault());
    return this.result(created);
  }
  private result(value: Wire) {
    return { content: [{ type: 'text', text: JSON.stringify(value) }] };
  }
}
