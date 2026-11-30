import { describe, expect, it } from 'vitest';
import { compactSignatureHtml } from '../compact-signature-html';
import { sanitizeSignatureHtml } from '../email-sanitization';
describe('compact signature serialization', () => {
  it('keeps the same safe DOM with fewer bytes, including dangerous attribute delimiters', () => {
    const html = '<table cellpadding="0" width="560"><tr><td style="color:#123456"><img src="https://example.com/logo.png" width="96" alt="a &quot; b"><a href="https://example.com/?x=1&amp;y=2">فرع &lt;new&gt;</a></td></tr></table>';
    const compact = compactSignatureHtml(html);
    const parse = (value: string) => new DOMParser().parseFromString(value, 'text/html').body.innerHTML;
    expect(parse(compact)).toBe(parse(sanitizeSignatureHtml(html)));
    expect(compact.length).toBeLessThan(sanitizeSignatureHtml(html).length);
    expect(compactSignatureHtml('<img src="https://example.com/x" onerror="alert(1)">')).not.toContain('onerror');
  });
});
