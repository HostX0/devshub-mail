#!/usr/bin/env node
/** Read-only browser CORS smoke check. Node 20+; no application dependencies. */
import {pathToFileURL} from 'node:url';

function httpsUrl(value) {
  const url = new URL(value);
  if (url.protocol !== 'https:' || url.username || url.password || url.hash) throw new Error('Use an HTTPS URL without credentials or fragment.');
  return url;
}
function allowOrigin(response, origin, label) {
  if (response.headers.get('access-control-allow-origin') !== origin) throw new Error(`${label}: missing or conflicting Access-Control-Allow-Origin.`);
}
function allowTokens(response, header, required, label) {
  const tokens = (response.headers.get(header) || '').toLowerCase().split(',').map(x => x.trim());
  if (required.some(token => !tokens.includes(token.toLowerCase()))) throw new Error(`${label}: ${header} does not allow the browser request.`);
}

export async function checkBrowserJmap({sessionUrl, webmailOrigin, allowedOrigins = [], username, password, fetchImpl = fetch}) {
  const session = httpsUrl(sessionUrl);
  const origin = httpsUrl(webmailOrigin).origin;
  if (webmailOrigin !== origin) throw new Error('Webmail origin must not include a path or trailing slash.');
  if (!!username !== !!password) throw new Error('Provide both JMAP_CHECK_USERNAME and JMAP_CHECK_PASSWORD, or neither.');
  const allowed = new Set([session.origin, ...allowedOrigins.map(x => httpsUrl(x).origin)]);
  const authorization = username ? `Basic ${Buffer.from(`${username}:${password}`).toString('base64')}` : undefined;
  const request = async (url, options) => {
    const target = httpsUrl(url);
    if (!allowed.has(target.origin)) throw new Error(`Discovered JMAP origin ${target.origin} is not explicitly allowed. No credential was sent.`);
    // Never forward credentials through redirects, including same-host redirects.
    const response = await fetchImpl(target.href, {...options, redirect: 'error', signal: AbortSignal.timeout(15000)});
    if (!response.ok) throw new Error(`JMAP ${options.method || 'GET'} returned HTTP ${response.status}.`);
    allowOrigin(response, origin, `${options.method || 'GET'} ${target.origin}`);
    return response;
  };
  const preflight = async (url, method, headers) => {
    const response = await request(url, {method: 'OPTIONS', headers: {Origin: origin, 'Access-Control-Request-Method': method, 'Access-Control-Request-Headers': headers.join(', ')}});
    allowTokens(response, 'access-control-allow-methods', [method], 'OPTIONS');
    allowTokens(response, 'access-control-allow-headers', headers, 'OPTIONS');
  };
  await preflight(session.href, 'GET', ['authorization']);
  const sessionResponse = await request(session.href, {headers: {Origin: origin, ...(authorization ? {Authorization: authorization} : {})}});
  const data = await sessionResponse.json();
  if (typeof data.apiUrl !== 'string') throw new Error('Session has no JMAP API URL.');
  if (authorization && (!data.username || !Object.keys(data.accounts || {}).length)) throw new Error('Session is not authenticated.');
  await preflight(data.apiUrl, 'POST', ['authorization', 'content-type']);
  if (authorization) {
    const response = await request(data.apiUrl, {method: 'POST', headers: {Origin: origin, Authorization: authorization, 'Content-Type': 'application/json'}, body: JSON.stringify({using: ['urn:ietf:params:jmap:core'], methodCalls: [['Core/echo', {check: 'browser-cors'}, 'echo']]})});
    const echo = await response.json();
    if (!echo.methodResponses?.some(x => x[0] === 'Core/echo' && x[1]?.check === 'browser-cors' && x[2] === 'echo')) throw new Error('Authenticated read-only JMAP echo did not succeed.');
  }
  return {sessionOrigin: session.origin, apiOrigin: new URL(data.apiUrl).origin, authenticated: !!authorization};
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [sessionUrl, webmailOrigin, ...allowedOrigins] = process.argv.slice(2);
  try {
    if (!sessionUrl || !webmailOrigin) throw new Error('Usage: node deploy/check-browser-jmap.mjs SESSION_URL WEBMAIL_ORIGIN [ALLOWED_DISCOVERED_ORIGIN ...]');
    const result = await checkBrowserJmap({sessionUrl, webmailOrigin, allowedOrigins, username: process.env.JMAP_CHECK_USERNAME, password: process.env.JMAP_CHECK_PASSWORD});
    console.log(`Browser CORS headers passed for session and discovered API. Authenticated echo: ${result.authenticated ? 'passed' : 'not checked (no credentials)'}. Still verify sign-in in a real browser.`);
  } catch (error) {
    // Do not log fetch objects, response bodies, environment values or credentials.
    console.error(error instanceof Error ? error.message : 'Browser JMAP check failed.');
    process.exitCode = 1;
  }
}
