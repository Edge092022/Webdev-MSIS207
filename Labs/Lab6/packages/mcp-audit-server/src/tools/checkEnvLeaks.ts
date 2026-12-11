import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { z } from 'zod';
import { assertDirectory, walk } from '../lib/walk.js';

export const CheckEnvLeaksInput = z.object({
  root: z.string().min(1).describe('Directory to scan (absolute or relative to the server cwd)'),
  maxFiles: z.number().int().positive().max(20000).default(5000).describe('Upper bound on files scanned'),
});

const Finding = z.object({
  file: z.string(),
  line: z.number().int(),
  rule: z.enum(['aws-access-key', 'google-api-key', 'private-key', 'openai-style-key', 'hardcoded-secret', 'herokuapp-url', 'env-not-ignored']),
  severity: z.enum(['high', 'medium']),
  snippet: z.string().describe('Matched text with the secret value redacted'),
});

export const CheckEnvLeaksOutput = z.object({
  root: z.string(),
  scannedFiles: z.number().int(),
  findings: z.array(Finding),
});

export type CheckEnvLeaksResult = z.infer<typeof CheckEnvLeaksOutput>;
type FindingT = z.infer<typeof Finding>;

const TEXT_EXT = /\.(?:[cm]?[jt]sx?|json|ya?ml|toml|ini|cfg|conf|env|md|html|py|sh|txt|properties)$/i;
const ENV_FILE = /(^|\/)\.env(\.[^/]*)?$/;
const ENV_EXAMPLE = /(^|\/)\.env\.(example|sample|template)$/;

const RULES: { rule: FindingT['rule']; severity: FindingT['severity']; re: RegExp }[] = [
  { rule: 'aws-access-key', severity: 'high', re: /\b(?:AKIA|ASIA)[0-9A-Z]{16}\b/ },
  { rule: 'google-api-key', severity: 'high', re: /\bAIza[0-9A-Za-z_-]{35}\b/ },
  { rule: 'private-key', severity: 'high', re: /-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----/ },
  { rule: 'openai-style-key', severity: 'high', re: /\bsk-(?:proj-|ant-)?[A-Za-z0-9_-]{20,}\b/ },
  {
    rule: 'hardcoded-secret',
    severity: 'medium',
    re: /\b[\w-]*(?:secret|api[_-]?key|access[_-]?key|token|passw(?:or)?d)[\w-]*["']?\s*[:=]\s*["'`]([^"'`\s]{8,})["'`]/i,
  },
  { rule: 'herokuapp-url', severity: 'medium', re: /\b[a-z0-9-]+\.herokuapp\.com\b/i },
];

/** Values that are obviously placeholders, not real secrets. */
const PLACEHOLDER = /^(?:fake|dummy|example|changeme|your[-_]|xxx|placeholder|test|<)/i;
const LOCKFILE = /(^|\/)(?:package-lock\.json|pnpm-lock\.yaml|yarn\.lock|bun\.lock)$/;

/** A secret-looking value mixes letters and digits; plain words (`current-password`) or versions (`3.1.0`) do not. */
function looksLikeSecret(value: string): boolean {
  return /[A-Za-z]/.test(value) && /\d/.test(value) && !PLACEHOLDER.test(value) && !/^\d+(?:\.\d+)+/.test(value);
}

function redact(line: string): string {
  const trimmed = line.trim().slice(0, 160);
  return trimmed.replace(/(["'`]?)([A-Za-z0-9_\-+/=]{8,})\1/g, (_m, q: string, v: string) => `${q}${v.slice(0, 4)}…[redacted]${q}`);
}

/** Minimal .gitignore matcher: enough for the common env patterns (`.env`, `.env*`, `*.env`, `.env.*`). */
async function loadIgnoreMatchers(root: string): Promise<RegExp[]> {
  let text = '';
  try {
    text = await readFile(path.join(root, '.gitignore'), 'utf8');
  } catch {
    return [];
  }
  const matchers: RegExp[] = [];
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.trim();
    if (!line || line.startsWith('#') || line.startsWith('!')) continue;
    const body = line.replace(/^\//, '').replace(/\/$/, '');
    const re = body
      .split('*')
      .map((part) => part.replace(/[.+?^${}()|[\]\\]/g, '\\$&'))
      .join('[^/]*');
    matchers.push(new RegExp(`(^|/)${re}$`));
  }
  // Negations (e.g. `!.env.example`) are honoured by ENV_EXAMPLE below.
  return matchers;
}

export async function checkEnvLeaks(input: z.input<typeof CheckEnvLeaksInput>): Promise<CheckEnvLeaksResult> {
  const { root, maxFiles } = CheckEnvLeaksInput.parse(input);
  const abs = await assertDirectory(root);
  const files = await walk(abs, (rel) => (TEXT_EXT.test(rel) || ENV_FILE.test(rel)) && !LOCKFILE.test(rel), maxFiles);
  const ignore = await loadIgnoreMatchers(abs);
  const findings: FindingT[] = [];

  for (const rel of files) {
    if (ENV_FILE.test(rel) && !ENV_EXAMPLE.test(rel) && !ignore.some((re) => re.test(rel))) {
      findings.push({ file: rel, line: 0, rule: 'env-not-ignored', severity: 'high', snippet: `${rel} is not covered by .gitignore` });
    }

    let text: string;
    try {
      text = await readFile(path.join(abs, rel), 'utf8');
    } catch (err) {
      console.error(`[check_env_leaks] cannot read ${rel}:`, err);
      continue;
    }
    if (text.length > 1_000_000) continue; // skip huge/generated files

    const lines = text.split(/\r?\n/);
    lines.forEach((line, i) => {
      for (const { rule, severity, re } of RULES) {
        const m = re.exec(line);
        if (!m) continue;
        if (rule === 'hardcoded-secret' && (!looksLikeSecret(m[1] ?? '') || /process\.env|import\.meta\.env/.test(line))) continue;
        findings.push({ file: rel, line: i + 1, rule, severity, snippet: redact(line) });
      }
    });
  }

  return { root: abs, scannedFiles: files.length, findings };
}
