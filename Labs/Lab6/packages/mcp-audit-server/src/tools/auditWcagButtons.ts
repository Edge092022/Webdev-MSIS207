import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { z } from 'zod';
import { assertDirectory, walk } from '../lib/walk.js';

export const AuditWcagButtonsInput = z.object({
  root: z.string().min(1).describe('Directory containing .tsx/.jsx files to audit'),
  maxFiles: z.number().int().positive().max(20000).default(5000),
});

const Issue = z.object({
  file: z.string(),
  line: z.number().int(),
  rule: z.enum(['clickable-non-interactive', 'button-no-accessible-name', 'button-missing-type']),
  wcag: z.string().describe('WCAG 2.2 success criterion'),
  severity: z.enum(['error', 'warning']),
  element: z.string().describe('Opening tag, truncated'),
  fix: z.string(),
});

export const AuditWcagButtonsOutput = z.object({
  root: z.string(),
  scannedFiles: z.number().int(),
  issues: z.array(Issue),
  summary: z.object({ errors: z.number().int(), warnings: z.number().int() }),
});

export type AuditWcagButtonsResult = z.infer<typeof AuditWcagButtonsOutput>;
type IssueT = z.infer<typeof Issue>;

interface Tag {
  name: string;
  attrs: string;
  start: number;
  end: number; // index just after '>'
  selfClosing: boolean;
}

/**
 * Read a JSX opening tag starting at `<`, respecting quotes and `{…}` expressions
 * (so `onClick={() => a > b}` does not end the tag early).
 */
function readTag(src: string, start: number): Tag | null {
  const m = /^<([A-Za-z][\w.]*)/.exec(src.slice(start, start + 64));
  if (!m || !m[1]) return null;
  let i = start + m[0].length;
  let depth = 0;
  let quote: string | null = null;
  for (; i < src.length; i++) {
    const c = src[i];
    if (quote) {
      if (c === quote) quote = null;
    } else if (c === '"' || c === "'" || c === '`') {
      quote = c;
    } else if (c === '{') {
      depth++;
    } else if (c === '}') {
      depth--;
    } else if (c === '>' && depth === 0) {
      const attrs = src.slice(start + m[0].length, i);
      return { name: m[1], attrs, start, end: i + 1, selfClosing: attrs.trimEnd().endsWith('/') };
    }
  }
  return null;
}

const hasAttr = (attrs: string, name: string) => new RegExp(`(^|\\s)${name}\\s*=`).test(attrs);

/** Visible text of a button body: drop aria-hidden elements and tags, keep text and {expressions}. */
function accessibleText(inner: string): string {
  return inner
    .replace(/<(\w+)[^>]*aria-hidden=(?:"true"|\{true\})[^>]*>[\s\S]*?<\/\1>/g, '')
    .replace(/<(\w+)[^>]*aria-hidden=(?:"true"|\{true\})[^>]*\/>/g, '')
    .replace(/<img\b[^>]*\balt=(["'])(.+?)\1[^>]*\/?>/g, ' $2 ')
    .replace(/<[^>]+>/g, '')
    .replace(/\{\s*\/\*[\s\S]*?\*\/\s*\}/g, '')
    .trim();
}

const lineOf = (src: string, index: number) => src.slice(0, index).split('\n').length;
const short = (s: string) => s.replace(/\s+/g, ' ').slice(0, 120);

export function auditSource(file: string, src: string): IssueT[] {
  const issues: IssueT[] = [];
  for (let i = src.indexOf('<'); i !== -1; i = src.indexOf('<', i + 1)) {
    const tag = readTag(src, i);
    if (!tag) continue;
    const element = short(src.slice(tag.start, tag.end));

    if (/^(div|span|li|p|section|article|img|td|tr)$/.test(tag.name) && hasAttr(tag.attrs, 'onClick')) {
      const fakeButton = /role=["']button["']/.test(tag.attrs) && hasAttr(tag.attrs, 'tabIndex') && hasAttr(tag.attrs, 'onKeyDown');
      if (!fakeButton) {
        issues.push({
          file,
          line: lineOf(src, tag.start),
          rule: 'clickable-non-interactive',
          wcag: '2.1.1 Keyboard; 4.1.2 Name, Role, Value',
          severity: 'error',
          element,
          fix: `Replace <${tag.name} onClick> with <button type="button"> (keyboard + role for free).`,
        });
      }
    }

    if (tag.name === 'button') {
      const named = ['aria-label', 'aria-labelledby', 'title'].some((a) => hasAttr(tag.attrs, a));
      let text = '';
      if (!tag.selfClosing) {
        const close = src.indexOf('</button>', tag.end);
        text = close === -1 ? '' : accessibleText(src.slice(tag.end, close));
      }
      if (!named && text === '') {
        issues.push({
          file,
          line: lineOf(src, tag.start),
          rule: 'button-no-accessible-name',
          wcag: '4.1.2 Name, Role, Value',
          severity: 'error',
          element,
          fix: 'Add visible text or aria-label describing the action (icon-only buttons need aria-label).',
        });
      }
      if (!hasAttr(tag.attrs, 'type')) {
        issues.push({
          file,
          line: lineOf(src, tag.start),
          rule: 'button-missing-type',
          wcag: '3.2.2 On Input',
          severity: 'warning',
          element,
          fix: 'Add type="button" (or type="submit" for the form submit) to avoid accidental form submission.',
        });
      }
    }
    i = Math.max(i, tag.end - 1);
  }
  return issues;
}

export async function auditWcagButtons(input: z.input<typeof AuditWcagButtonsInput>): Promise<AuditWcagButtonsResult> {
  const { root, maxFiles } = AuditWcagButtonsInput.parse(input);
  const abs = await assertDirectory(root);
  const files = await walk(abs, (rel) => /\.(?:tsx|jsx)$/.test(rel), maxFiles);
  const issues: IssueT[] = [];
  for (const rel of files) {
    try {
      issues.push(...auditSource(rel, await readFile(path.join(abs, rel), 'utf8')));
    } catch (err) {
      console.error(`[audit_wcag_buttons] cannot read ${rel}:`, err);
    }
  }
  const errors = issues.filter((x) => x.severity === 'error').length;
  return { root: abs, scannedFiles: files.length, issues, summary: { errors, warnings: issues.length - errors } };
}
