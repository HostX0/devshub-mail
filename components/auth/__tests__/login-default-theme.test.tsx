import React from 'react';
import {render} from '@testing-library/react';
import {expect, it, vi} from 'vitest';
const route = vi.hoisted(() => ({pathname: '/ar/login'}));
vi.mock('next/navigation', () => ({usePathname: () => route.pathname}));
import {LoginDefaultTheme} from '../login-default-theme';
it('removes the login fallback on mailbox navigation so user theme choices win', () => {
  const view = render(<LoginDefaultTheme css=":root{--color-primary:blue}" nonce="example" />);
  expect(document.getElementById('login-default-theme')?.getAttribute('nonce')).toBe('example');
  route.pathname = '/ar/mail';
  view.rerender(<LoginDefaultTheme css=":root{--color-primary:blue}" nonce="example" />);
  expect(document.getElementById('login-default-theme')).toBeNull();
});
