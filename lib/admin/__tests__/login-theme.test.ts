import {beforeEach, describe, expect, it, vi} from 'vitest';
vi.mock('../plugin-registry', () => ({getTheme: vi.fn(), getThemeCSS: vi.fn()}));
import {getTheme, getThemeCSS} from '../plugin-registry';
import {loginDefaultThemeCss} from '../login-theme';
import {DEFAULT_THEME_POLICY} from '../types';
const policy = {...DEFAULT_THEME_POLICY, defaultThemeId: 'company'};
beforeEach(() => {
  vi.mocked(getTheme).mockReset().mockResolvedValue({id: 'company', enabled: true} as never);
  vi.mocked(getThemeCSS).mockReset().mockResolvedValue(':root{--color-primary:#486aa6}');
});
describe('anonymous default login theme', () => {
  it.each(['/login', '/ar/login', '/admin/login'])('renders configured theme before sign-in on %s', async path => {
    expect(await loginDefaultThemeCss(path, policy)).toContain('#486aa6');
  });
  it('does not impose the login fallback on the signed-in app', async () => {
    expect(await loginDefaultThemeCss('/ar/mail', policy)).toBe('');
    expect(getTheme).not.toHaveBeenCalled();
  });
  it('omits disabled or removed themes', async () => {
    expect(await loginDefaultThemeCss('/login', {...policy, disabledThemes: ['company']})).toBe('');
    vi.mocked(getTheme).mockResolvedValue(null);
    expect(await loginDefaultThemeCss('/login', policy)).toBe('');
  });
  it('keeps the style raw-text element intact', async () => {
    vi.mocked(getThemeCSS).mockResolvedValue('/* </style><script> */');
    expect(await loginDefaultThemeCss('/login', policy)).not.toContain('<');
  });
  it('keeps login reachable during theme storage failure', async () => {
    vi.mocked(getTheme).mockRejectedValue(new Error('offline'));
    expect(await loginDefaultThemeCss('/login', policy)).toBe('');
  });
});
