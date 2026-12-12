import { NextRequest, NextResponse } from 'next/server';
import { mailboxAdminManager as manager, mailboxAdminErrorResponse as errorResponse } from '@/lib/stalwart/mailbox-admin-request';
import { MailboxAdminError, validateMailboxInput } from '@/lib/stalwart/mailbox-management';
import { rejectCrossOriginRequest } from '@/lib/security/same-origin';
import { rejectNonJsonBody } from '@/app/api/auth/json-request';
import { auditLog } from '@/lib/admin/audit';
import { getClientIP } from '@/lib/admin/session';
export async function GET(request: NextRequest) {
  try {
    const { m } = await manager(request);
    return NextResponse.json(await m.list(), { headers: { 'Cache-Control': 'no-store' } });
  } catch (error) { return errorResponse(error); }
}
export async function POST(request: NextRequest) {
  const rejected = rejectCrossOriginRequest(request);
  if (rejected) return rejected;
  const nonJson = rejectNonJsonBody(request);
  if (nonJson) return nonJson;
  try {
    if (Number(request.headers.get('content-length') ?? 0) > 8192) throw new MailboxAdminError(413, 'too_large', 'Mailbox request is too large.');
    const reader = request.body?.getReader();
    const chunks: Uint8Array[] = [];
    let size = 0;
    if (reader) {
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        size += value.byteLength;
        if (size > 8192) { await reader.cancel(); throw new MailboxAdminError(413, 'too_large', 'Mailbox request is too large.'); }
        chunks.push(value);
      }
    }
    const body = Buffer.concat(chunks).toString('utf8');
    let data: unknown;
    try { data = JSON.parse(body); } catch { throw new MailboxAdminError(400, 'invalid_input', 'Enter a valid mailbox request.'); }
    const input = validateMailboxInput(data);
    const { m, actor } = await manager(request);
    const result = await m.mutate(input);
    await auditLog(`mailbox.${input.action}`, {
      actor, id: result.id, ...(result.email ? { email: result.email } : {}),
      ...(input.quotaBytes !== undefined ? { quotaBytes: input.quotaBytes } : {}),
      ...(result.removedAliases ? { removedAliases: result.removedAliases } : {}),
      passwordChanged: input.password !== undefined,
    }, getClientIP(request));
    return NextResponse.json({ ok: true, ...result }, { headers: { 'Cache-Control': 'no-store' } });
  } catch (error) { return errorResponse(error); }
}
