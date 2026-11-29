import {
  mkdirSync,
  readFileSync,
  writeFileSync,
  renameSync,
  existsSync,
  unlinkSync,
} from 'node:fs';
import { join } from 'node:path';
import { randomUUID } from 'node:crypto';
import type { History } from './history';
/** Separate native homes prevent exchanging or overwriting OAuth token files. */
export class AccountProfiles {
  private rows: Array<{ id: string; name: string }>;
  active: string;
  constructor(
    private root: string,
    private history: History,
    private defaultHome: () => string,
  ) {
    this.rows = history.value('account-profiles') ?? [];
    this.active = history.value('active-account-profile') ?? 'default';
    if (this.active !== 'default' && !this.rows.some((r) => r.id === this.active))
      throw Error('Saved account profile is missing.');
  }
  list() {
    return {
      active: this.active,
      profiles: [{ id: 'default', name: 'Original Grok profile' }, ...this.rows],
    };
  }
  home(id = this.active) {
    if (id === 'default') return this.defaultHome();
    if (!this.rows.some((r) => r.id === id)) throw Error('Account profile unavailable.');
    const home = join(this.root, id, 'grok');
    mkdirSync(home, { recursive: true });
    return home;
  }
  keyRoot() {
    if (this.active === 'default') return undefined;
    return join(this.root, this.active);
  }
  add(name: string) {
    if (
      typeof name !== 'string' ||
      !name.trim() ||
      name.length > 80 ||
      /[\r\n\0]/.test(name) ||
      this.rows.length >= 10
    )
      throw Error('Enter an account name (up to ten profiles).');
    const row = { id: randomUUID(), name: name.trim() };
    const next = [...this.rows, row];
    this.history.setValue('account-profiles', next);
    this.rows = next;
    return this.list();
  }
  select(id: string) {
    this.home(id);
    this.history.setValue('active-account-profile', id);
    this.active = id;
  }
  environment(base: NodeJS.ProcessEnv) {
    if (this.active === 'default') return base;
    const home = this.home();
    // Share reviewed configuration, including inline values the owner placed there.
    // Never copy native auth/MCP credential files, sessions or xAI key files.
    const temporary = join(home, 'config-' + randomUUID() + '.tmp');
    try {
      writeFileSync(temporary, readFileSync(join(this.defaultHome(), 'config.toml')), {
        mode: 0o600,
        flag: 'wx',
      });
      renameSync(temporary, join(home, 'config.toml'));
    } catch (e) {
      if ((e as NodeJS.ErrnoException).code !== 'ENOENT') throw e;
    } finally {
      if (existsSync(temporary)) unlinkSync(temporary);
    }
    return { ...base, GROK_HOME: home };
  }
}
