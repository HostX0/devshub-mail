import test from 'node:test';
import assert from 'node:assert/strict';
import {checkBrowserJmap} from './check-browser-jmap.mjs';

const origin = 'https://webmail.example.test';
const sessionUrl = 'https://mail.example.test/jmap/session';
function backend({missingOrigin = false, preflightHeaders = 'authorization, content-type', apiUrl = 'https://mail.example.test/jmap/', echo = true} = {}) {
  const calls = [];
  const fetchImpl = async (url, options) => {
    calls.push({url, options});
    const headers = {'Content-Type': 'application/json', 'Access-Control-Allow-Methods': 'GET, POST, OPTIONS', 'Access-Control-Allow-Headers': preflightHeaders};
    if (!missingOrigin) headers['Access-Control-Allow-Origin'] = origin;
    if (options.method === 'OPTIONS') return new Response(null, {status: 204, headers});
    if (options.method === 'POST') return Response.json({methodResponses: echo ? [['Core/echo', {check: 'browser-cors'}, 'echo']] : [['error', {type: 'forbidden'}, 'echo']]}, {headers});
    return Response.json({apiUrl, username: options.headers.Authorization ? 'check@example.test' : '', accounts: options.headers.Authorization ? {a: {}} : {}}, {headers});
  };
  return {fetchImpl, calls};
}
const input = {sessionUrl, webmailOrigin: origin, username: 'check@example.test', password: 'synthetic-test-password'};
test('checks preflight, session and authenticated discovered API without mail writes', async () => {
  const fake = backend();
  assert.equal((await checkBrowserJmap({...input, ...fake})).authenticated, true);
  assert.deepEqual(fake.calls.map(x => x.options.method || 'GET'), ['OPTIONS', 'GET', 'OPTIONS', 'POST']);
  assert.ok(fake.calls.every(x => x.options.redirect === 'error'));
  assert.ok(fake.calls.filter(x => x.options.method === 'OPTIONS').every(x => !x.options.headers.Authorization));
});
test('HTTP 200/204 alone does not hide the missing Caddy CORS header', async () => {
  await assert.rejects(checkBrowserJmap({...input, ...backend({missingOrigin: true})}), /Access-Control-Allow-Origin/);
});
test('rejects preflight which omits Authorization', async () => {
  await assert.rejects(checkBrowserJmap({...input, ...backend({preflightHeaders: 'content-type'})}), /allow-headers/);
});
test('does not forward mailbox credentials to an unapproved discovered host', async () => {
  const fake = backend({apiUrl: 'https://other.example.test/jmap/'});
  await assert.rejects(checkBrowserJmap({...input, ...fake}), /not explicitly allowed/);
  assert.equal(fake.calls.length, 2);
});
test('checks a shared backend only when its origin is explicitly approved', async () => {
  const fake = backend({apiUrl: 'https://shared.example.test/jmap/'});
  const result = await checkBrowserJmap({...input, ...fake, allowedOrigins: ['https://shared.example.test']});
  assert.equal(result.apiOrigin, 'https://shared.example.test');
});
test('surfaces JMAP method failure even when transport returns HTTP 200', async () => {
  await assert.rejects(checkBrowserJmap({...input, ...backend({echo: false})}), /echo did not succeed/);
});
test('anonymous check cannot claim authenticated login', async () => {
  const result = await checkBrowserJmap({sessionUrl, webmailOrigin: origin, ...backend()});
  assert.equal(result.authenticated, false);
});
