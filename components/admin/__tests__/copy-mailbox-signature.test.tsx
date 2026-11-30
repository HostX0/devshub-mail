import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { CopyMailboxSignature } from '../copy-mailbox-signature';
import { apiFetch } from '@/lib/browser-navigation';
vi.mock('../use-admin-i18n', () => ({ useAdminI18n: () => ({ t: (english: string) => english }) }));
vi.mock('@/lib/browser-navigation', () => ({ apiFetch: vi.fn() }));
describe('signature duplication', () => {
  it('copies the original HTML and text without clipboard conversion or saving the source', async () => {
    const source = { id: 'signature', email: 'branch@example.com', htmlSignature: '<table cellpadding="0"><tr><td style="color:#123456">فرع</td></tr></table>', textSignature: 'فرع' };
    vi.mocked(apiFetch).mockImplementation(async path => Response.json(String(path).includes('signatures?') ? { identities: [source] } : { mailboxes: [{ id:'branch',email:source.email }] }));
    const copy = vi.fn(); render(<CopyMailboxSignature disabled={false} onCopy={copy} />);
    fireEvent.click(screen.getByText('Copy signature from another email'));
    await screen.findByRole('option', { name: source.email });
    fireEvent.change(screen.getByLabelText('Source email'), { target: {value:'branch'} });
    await waitFor(() => expect(screen.getByText('Use a copy of this signature')).toBeEnabled());
    fireEvent.click(screen.getByText('Use a copy of this signature'));
    expect(copy).toHaveBeenCalledWith(source);
    expect(vi.mocked(apiFetch).mock.calls.every(([,options]) => !options?.method || options.method === 'GET')).toBe(true);
  });
});
