import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { SignatureTemplateFields } from '../signature-template-fields';

vi.mock('../use-admin-i18n', () => ({ useAdminI18n: () => ({ t: (english: string) => english }) }));
vi.mock('@/components/identity/signature-editor', () => ({ textFromSignatureHtml: (html: string) => new DOMParser().parseFromString(html, 'text/html').body.textContent || '' }));

const original = '<table dir="rtl" cellpadding="0" cellspacing="0" style="width:360px;border:0"><tbody><tr><td style="padding:4px;color:#123456"><img src="https://example.com/logo.png" width="64" height="64"><span style="font-size:16px">Branch name</span><a href="mailto:old@example.com">old@example.com</a></td></tr></tbody></table>';
describe('branded signature detail editing', () => {
  it('preserves table, logo and styles while editing and clearing text, including escaped input', () => {
    const changed = vi.fn();
    const view = render(<SignatureTemplateFields html={original} disabled={false} onChange={changed} />);
    const field = screen.getByLabelText('Text 1');
    fireEvent.change(field, { target: { value: '' } });
    let html = changed.mock.calls.at(-1)![0];
    view.rerender(<SignatureTemplateFields html={html} disabled={false} onChange={changed} />);
    expect(screen.getByLabelText('Text 1')).toHaveValue('');
    fireEvent.change(screen.getByLabelText('Text 1'), { target: { value: 'فرع <new>' } });
    html = changed.mock.calls.at(-1)![0];
    const doc = new DOMParser().parseFromString(html, 'text/html');
    expect(doc.querySelector('span')?.textContent).toBe('فرع <new>');
    expect(doc.querySelector('new')).toBeNull();
    expect(doc.querySelector('table')?.getAttribute('style')).toBe('width:360px;border:0');
    expect(doc.querySelector('table')?.getAttribute('cellpadding')).toBe('0');
    expect(doc.querySelector('td')?.getAttribute('style')).toBe('padding:4px;color:#123456');
    expect(doc.querySelector('img')?.getAttribute('width')).toBe('64');
    expect(doc.querySelector('img')?.getAttribute('src')).toBe('https://example.com/logo.png');
    expect(original).toContain('Branch name');
    view.rerender(<SignatureTemplateFields html={original} disabled={false} onChange={changed} />);
    expect(screen.getByLabelText('Text 1')).toHaveValue('Branch name');
  });
  it('edits link destinations independently and removes unsafe schemes from output', () => {
    const changed = vi.fn();
    render(<SignatureTemplateFields html={original} disabled={false} onChange={changed} />);
    fireEvent.change(screen.getByLabelText('Link destination 3'), { target: { value: 'mailto:new@example.com' } });
    expect(new DOMParser().parseFromString(changed.mock.calls.at(-1)![0], 'text/html').querySelector('a')?.getAttribute('href')).toBe('mailto:new@example.com');
    fireEvent.change(screen.getByLabelText('Link destination 3'), { target: { value: 'javascript:alert(1)' } });
    expect(changed.mock.calls.at(-1)![0]).not.toContain('javascript:');
  });
});
