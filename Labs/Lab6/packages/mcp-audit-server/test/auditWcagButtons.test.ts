import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { AuditWcagButtonsOutput, auditSource, auditWcagButtons } from '../src/tools/auditWcagButtons.js';

const here = path.dirname(fileURLToPath(import.meta.url));
const fixtures = path.join(here, 'fixtures', 'inaccessible');

describe('audit_wcag_buttons', () => {
  it('flags div/span onClick, icon-only button without name, and missing type', async () => {
    const result = await auditWcagButtons({ root: fixtures });
    expect(AuditWcagButtonsOutput.safeParse(result).success).toBe(true);

    const bad = result.issues.filter((i) => i.file === 'Bad.tsx').map((i) => `${i.line}:${i.rule}`);
    expect(bad).toEqual([
      '5:clickable-non-interactive',
      '8:clickable-non-interactive', // `1 > 0` inside {…} must not end the tag early
      '9:button-no-accessible-name',
      '12:button-missing-type',
    ]);
    expect(result.summary).toEqual({ errors: 3, warnings: 1 });
  });

  it('reports nothing for the accessible fixture', async () => {
    const result = await auditWcagButtons({ root: fixtures });
    expect(result.issues.filter((i) => i.file === 'Good.tsx')).toEqual([]);
  });

  it('accepts a keyboard-complete role="button" element', () => {
    const src = '<div role="button" tabIndex={0} onKeyDown={k} onClick={c}>Go</div>';
    expect(auditSource('x.tsx', src)).toEqual([]);
  });

  it('throws a readable error for a missing directory', async () => {
    await expect(auditWcagButtons({ root: path.join(fixtures, 'nope') })).rejects.toThrow(/Directory not found/);
  });
});
