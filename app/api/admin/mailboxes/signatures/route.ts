import { NextRequest, NextResponse } from 'next/server';
import { mailboxAdminManager, mailboxAdminErrorResponse } from '@/lib/stalwart/mailbox-admin-request';
import { MailboxAdminError } from '@/lib/stalwart/mailbox-management';
import { rejectCrossOriginRequest } from '@/lib/security/same-origin';
import { rejectNonJsonBody } from '@/app/api/auth/json-request';
import { auditLog } from '@/lib/admin/audit';
import { getClientIP } from '@/lib/admin/session';

const headers = { 'Cache-Control': 'no-store' };
export async function GET(request: NextRequest) {
  try {
    const { m } = await mailboxAdminManager(request);
    return NextResponse.json(await m.signatures(request.nextUrl.searchParams.get('id') ?? ''), { headers });
  } catch (error) { return mailboxAdminErrorResponse(error); }
}
export async function PUT(request: NextRequest) {
  const rejected = rejectCrossOriginRequest(request) ?? rejectNonJsonBody(request);
  if (rejected) return rejected;
  try {
    const { m, actor } = await mailboxAdminManager(request);
    const reader = request.body?.getReader();
    const chunks: Uint8Array[] = [];
    let size = 0;
    if (reader) {
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        size += value.byteLength;
        if (size > 20000) {
          await reader.cancel();
          throw new MailboxAdminError(413, 'too_large', 'Signature request is too large.');
        }
        chunks.push(value);
      }
    }
    let body;
    try { body = JSON.parse(Buffer.concat(chunks).toString('utf8')); }
    catch { throw new MailboxAdminError(400, 'invalid_input', 'Enter a valid signature.'); }
    if (!body || typeof body !== 'object' || Array.isArray(body)
      || ['id', 'identityId', 'state', 'htmlSignature', 'textSignature'].some(key => typeof body[key] !== 'string')
      || !body.id || !body.identityId || !body.state
      || body.id.length > 128 || body.identityId.length > 128 || body.state.length > 512) {
      throw new MailboxAdminError(400, 'invalid_input', 'Enter a valid signature.');
    }
    // Signature HTML is stored as mail content. The editor and every display sanitize it.
    const html = body.htmlSignature;
    if (Buffer.byteLength(html) > 2047 || Buffer.byteLength(body.textSignature) > 2047) {
      throw new MailboxAdminError(400, 'too_large', 'Each signature must fit within 2047 UTF-8 bytes.');
    }
    const result = await m.saveSignature(body.id, body.identityId, body.state, html, body.textSignature);
    await auditLog('mailbox.signature.update', { actor, id: body.id, identityId: body.identityId }, getClientIP(request));
    return NextResponse.json(result, { headers });
  } catch (error) { return mailboxAdminErrorResponse(error); }
}
