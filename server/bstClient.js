import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import crypto from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const execFileAsync = promisify(execFile);
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, '..');

const DEFAULT_BIN = path.join(
  ROOT_DIR,
  'c_engine',
  process.platform === 'win32' ? 'bst_engine.exe' : 'bst_engine'
);
const DEFAULT_WORDS = path.join(ROOT_DIR, 'data', 'words.txt');

export class BstClient {
  constructor({ binPath = DEFAULT_BIN, wordsPath = DEFAULT_WORDS } = {}) {
    this.binPath = binPath;
    this.wordsPath = wordsPath;
  }

  async _run(args) {
    const { stdout } = await execFileAsync(
      this.binPath,
      ['--words', this.wordsPath, ...args],
      { timeout: 5000 }
    );
    const parsed = JSON.parse(stdout.trim());
    if (parsed.error) {
      throw new Error(`BST Engine error: ${parsed.error}`);
    }
    return parsed;
  }

  async getCategories() {
    return this._run(['--categories']);
  }

  async getCount(category = 'All') {
    const args = ['--count'];
    if (category && category !== 'All') {
      args.push('--category', category);
    }
    const res = await this._run(args);
    return res.count;
  }

  async selectByIndex(k, category = 'All') {
    const args = ['--select', String(k)];
    if (category && category !== 'All') {
      args.push('--category', category);
    }
    return this._run(args);
  }

  async selectRandomWord(category = 'All', excludeKeys = new Set()) {
    const count = await this.getCount(category);
    if (!Number.isInteger(count) || count <= 0) {
      throw new Error(`No words available in BST for category "${category}"`);
    }

    const excluded = excludeKeys instanceof Set ? excludeKeys : new Set(excludeKeys || []);
    const startIdx = crypto.randomInt(0, count);
    let fallback = null;

    // Try random indices first to avoid repeats, then linear probe around the BST pool
    const maxAttempts = Math.min(count, 16);
    for (let attempt = 0; attempt < maxAttempts; attempt++) {
      const idx = attempt < 6
        ? crypto.randomInt(0, count)
        : (startIdx + attempt) % count;
      const picked = await this.selectByIndex(idx, category);
      if (!fallback) fallback = picked;
      if (!excluded.has(picked.key)) {
        return picked;
      }
    }

    return fallback;
  }
}
