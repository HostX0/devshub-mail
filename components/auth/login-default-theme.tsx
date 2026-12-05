'use client';
import {usePathname} from 'next/navigation';

/** Remove the anonymous login fallback on client navigation into the mailbox. */
export function LoginDefaultTheme({css, nonce}: {css: string; nonce?: string}) {
  const pathname = usePathname();
  if (!css || !pathname || !/(?:^|\/)login\/?$/.test(pathname)) return null;
  return <style id="login-default-theme" nonce={nonce} dangerouslySetInnerHTML={{__html: css}} />;
}
