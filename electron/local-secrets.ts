import {
  existsSync,
  mkdirSync,
  readFileSync,
  writeFileSync,
  renameSync,
  unlinkSync,
} from 'node:fs';
import { join } from 'node:path';
import { randomUUID } from 'node:crypto';
import { encryptedStorageAvailable } from './credential-storage';
export class LocalSecrets {
  private memory = new Map<string, string>();
  constructor(
    private root: string,
    private crypto: {
      isEncryptionAvailable(): boolean;
      getSelectedStorageBackend?(): string;
      encryptString(s: string): Buffer;
      decryptString(b: Buffer): string;
    },
  ) {
    mkdirSync(root, { recursive: true });
  }
  private path(id: string) {
    if (!/^[a-zA-Z0-9-]{1,80}$/.test(id)) throw Error('Invalid secret identifier.');
    return join(this.root, id + '.bin');
  }
  has(id: string) {
    return this.memory.has(id) || existsSync(this.path(id));
  }
  save(id: string, key: string, remember: boolean) {
    if (!key.trim() || key.length > 4096 || /[\r\n\0]/.test(key))
      throw Error('Enter a valid credential.');
    const file = this.path(id);
    if (remember) {
      if (!encryptedStorageAvailable(this.crypto))
        throw Error('Encrypted storage unavailable; use session-only credentials.');
      const temp = file + '.' + randomUUID();
      try {
        writeFileSync(temp, this.crypto.encryptString(key.trim()), { flag: 'wx', mode: 0o600 });
        renameSync(temp, file);
      } finally {
        if (existsSync(temp)) unlinkSync(temp);
      }
    } else if (existsSync(file)) unlinkSync(file);
    this.memory.set(id, key.trim());
  }
  get(id: string) {
    if (this.memory.has(id)) return this.memory.get(id)!;
    if (!existsSync(this.path(id))) throw Error('Re-enter the credential in Settings.');
    if (!encryptedStorageAvailable(this.crypto))
      throw Error('Secure system credential storage unavailable.');
    return this.crypto.decryptString(readFileSync(this.path(id)));
  }
  forget(id: string) {
    this.memory.delete(id);
    if (existsSync(this.path(id))) unlinkSync(this.path(id));
  }
}
