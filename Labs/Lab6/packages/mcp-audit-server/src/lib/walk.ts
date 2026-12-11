import { readdir, stat } from 'node:fs/promises';
import path from 'node:path';

const SKIP_DIRS = new Set(['node_modules', '.git', 'dist', 'build', 'coverage', '.vite', '.next']);

/** Recursively list files under `root` (skipping vendor/build dirs), up to `maxFiles`. */
export async function walk(root: string, accept: (rel: string) => boolean, maxFiles = 5000): Promise<string[]> {
  const out: string[] = [];
  async function visit(dir: string): Promise<void> {
    if (out.length >= maxFiles) return;
    const entries = await readdir(dir, { withFileTypes: true });
    for (const entry of entries) {
      if (out.length >= maxFiles) return;
      const abs = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        if (!SKIP_DIRS.has(entry.name)) await visit(abs);
      } else if (entry.isFile()) {
        const rel = path.relative(root, abs).split(path.sep).join('/');
        if (accept(rel)) out.push(rel);
      }
    }
  }
  await visit(root);
  return out;
}

/** Resolve and verify that `root` is an existing directory; throws a readable error otherwise. */
export async function assertDirectory(root: string): Promise<string> {
  const abs = path.resolve(root);
  let info;
  try {
    info = await stat(abs);
  } catch {
    throw new Error(`Directory not found: ${abs}`);
  }
  if (!info.isDirectory()) throw new Error(`Not a directory: ${abs}`);
  return abs;
}
