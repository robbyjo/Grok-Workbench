import { safeStorage } from 'electron';
import { existsSync, readFileSync, writeFileSync, unlinkSync } from 'node:fs';
import { join } from 'node:path';
import { encryptedStorageAvailable } from './credential-storage';
export class Credentials {
  private file: string;
  private session?: string;
  constructor(
    root: string,
    private allowEnvironment = true,
  ) {
    this.file = join(root, 'xai-api-key.bin');
  }
  private encryptionAvailable() {
    return encryptedStorageAvailable(safeStorage);
  }
  status() {
    return {
      saved: existsSync(this.file),
      session: Boolean(this.session),
      environment: this.allowEnvironment && Boolean(process.env.XAI_API_KEY),
      encryptedStorage: this.encryptionAvailable(),
    };
  }
  save(key: string, remember: boolean) {
    if (typeof key !== 'string' || !key.trim() || key.length > 4096 || /[\r\n\0]/.test(key))
      throw new Error('Enter a valid xAI API key in this local window.');
    if (remember) {
      if (!this.encryptionAvailable())
        throw new Error('Encrypted credential storage is unavailable. Use session-only storage.');
      writeFileSync(this.file, safeStorage.encryptString(key.trim()), { mode: 0o600 });
    } else if (existsSync(this.file)) unlinkSync(this.file);
    this.session = key.trim();
  }
  forget() {
    this.session = undefined;
    if (existsSync(this.file)) unlinkSync(this.file);
  }
  environment(mode: string) {
    const env = { ...process.env };
    if (!this.allowEnvironment) {
      delete env.XAI_API_KEY;
      delete env.GROK_CODE_XAI_API_KEY;
    }
    if (mode === 'oauth') {
      delete env.XAI_API_KEY;
      delete env.GROK_CODE_XAI_API_KEY;
      return env;
    }
    let key = this.session;
    if (!key && existsSync(this.file)) {
      try {
        if (!this.encryptionAvailable()) throw new Error('Secure system keyring unavailable.');
        key = safeStorage.decryptString(readFileSync(this.file));
      } catch {
        throw new Error(
          'The saved API key cannot be decrypted with this system account/keyring. Re-enter it locally or choose OAuth.',
        );
      }
    }
    if (key) env.XAI_API_KEY = key;
    if (mode === 'api' && !env.XAI_API_KEY && !env.GROK_CODE_XAI_API_KEY)
      throw new Error('Enter an API key in Settings or choose OAuth.');
    return env;
  }
}
