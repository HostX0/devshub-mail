import { getTheme, getThemeCSS } from './plugin-registry';
import type { ThemePolicy } from './types';

/** Anonymous login uses the operator's installed default without exposing the
 * private plugin registry or requiring a signed-in browser to download it. */
export async function loginDefaultThemeCss(pathname: string, policy: ThemePolicy): Promise<string> {
  if (!/(?:^|\/)login\/?$/.test(pathname)) return '';
  const id = policy.defaultThemeId;
  if (!id || policy.disabledThemes.includes(id)) return '';
  try {
    const theme = await getTheme(id);
    if (!theme?.enabled) return '';
    const css = await getThemeCSS(id);
    // The package reader already sanitizes token CSS. Escape literal '<' as
    // well: CSS placed in an HTML style raw-text element must not close it.
    return css?.replace(/</g, '\\3c ') ?? '';
  } catch {
    // A theme storage outage must never make sign-in unavailable.
    return '';
  }
}
