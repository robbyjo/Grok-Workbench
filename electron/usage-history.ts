import type { History } from './history';
import type { Wire } from '../shared/types';
export class UsageHistory {
  private rows: Wire[];
  constructor(private history: History) {
    this.rows = history.value('usage-history') ?? [];
  }
  record(
    key: string,
    threadId: string,
    projectId: string,
    accountId: string,
    model: string,
    value: Wire,
  ) {
    if (this.rows.some((r) => r.key === key)) return;
    const number = (n: unknown) =>
      typeof n === 'number' && Number.isFinite(n) && n >= 0 ? n : undefined;
    // Never turn cumulative process counters into per-turn totals or invent absent costs.
    const known = value?._scope === 'turn';
    const row = {
      key,
      threadId,
      projectId,
      accountId,
      model,
      at: new Date().toISOString(),
      input: known ? number(value.inputTokens) : undefined,
      output: known ? number(value.outputTokens) : undefined,
      cost:
        known && !value.usageIsIncomplete && !value.costIsPartial
          ? number(value.costUsdTicks)
          : undefined,
      incomplete: !known || Boolean(value.usageIsIncomplete),
      partialCost: !known || Boolean(value.costIsPartial),
    };
    const next = [...this.rows, row].slice(-20000);
    this.history.setValue('usage-history', next);
    this.rows = next;
  }
  report() {
    const days = new Map<string, Wire>();
    for (const row of this.rows) {
      const date = row.at.slice(0, 10),
        day = days.get(date) ?? {
          date,
          turns: 0,
          input: 0,
          output: 0,
          costTicks: 0,
          unknownTokens: 0,
          unknownCosts: 0,
        };
      day.turns++;
      day.input += row.input ?? 0;
      day.output += row.output ?? 0;
      day.costTicks += row.cost ?? 0;
      if (row.input === undefined || row.output === undefined || row.incomplete)
        day.unknownTokens++;
      if (row.cost === undefined || row.partialCost) day.unknownCosts++;
      days.set(date, day);
    }
    return {
      days: [...days.values()].sort((a, b) => b.date.localeCompare(a.date)),
      recent: this.rows.slice(-100).reverse(),
      retained: this.rows.length,
      limit: 20000,
      timezone: 'UTC',
      quota: 'Unavailable: local usage is not account quota.',
    };
  }
  clear() {
    this.history.setValue('usage-history', []);
    this.rows = [];
  }
}
