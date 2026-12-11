import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { useSettingsStore } from '@/stores/settings-store';

vi.mock('@/hooks/use-media-query', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/hooks/use-media-query')>()),
  useIsDesktop: () => false,
}));

const { MobileHeader } = await import('../mobile-header');
const { ContextMenuItem } = await import('@/components/ui/context-menu');

beforeEach(() => useSettingsStore.setState({ interfaceLayout: 'mountain-view' }));

describe('phone mailbox search and folder controls', () => {
  it('keeps search, clearing and account access in the search card', () => {
    const search = vi.fn();
    const clear = vi.fn();
    const { container } = render(<MobileHeader title="Inbox" onOpenSearch={search}
      searchPlaceholder="Find a message" searchActive onClearSearch={clear} />);
    fireEvent.click(screen.getByRole('button', { name: 'Find a message' }));
    fireEvent.click(screen.getByRole('button', { name: 'clear_search' }));
    expect(search).toHaveBeenCalledOnce();
    expect(clear).toHaveBeenCalledOnce();
    expect(container.querySelector('[data-mobile-mail-header]')).toContainElement(
      screen.getByRole('button', { name: 'switch_account' }));
  });

  it('keeps folder actions available below search and closes them after use', () => {
    const refresh = vi.fn();
    const { container } = render(<MobileHeader title="Sent" onOpenSearch={vi.fn()}
      menuItems={(close) => <ContextMenuItem label="Refresh folder"
        onClick={() => { close(); refresh(); }} />} />);
    const folder = container.querySelector('[data-mobile-mail-folder]');
    expect(folder).toHaveTextContent('Sent');
    expect(folder).toContainElement(screen.getByRole('button', { name: 'more' }));
    fireEvent.click(screen.getByRole('button', { name: 'more' }));
    fireEvent.click(screen.getByRole('menuitem', { name: 'Refresh folder' }));
    expect(refresh).toHaveBeenCalledOnce();
    expect(screen.queryByRole('menu')).toBeNull();
  });
});
