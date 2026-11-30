'use client';

import { useEffect, useState } from 'react';
import { apiFetch } from '@/lib/browser-navigation';
import { sanitizeSignatureHtmlForDisplay } from '@/lib/email-sanitization';
import { useAdminI18n } from './use-admin-i18n';
import { MailboxSignatures } from './mailbox-signatures';
import { Button } from '@/components/ui/button';
import type { MailboxRow } from '@/lib/stalwart/mailbox-management';

type IdentitySignature = { id: string; email: string; htmlSignature: string; textSignature: string };
type Entry = { mailbox: MailboxRow; identities?: IdentitySignature[]; failed?: boolean };

export function MailboxSignatureDirectory() {
  const { t } = useAdminI18n();
  const [entries, setEntries] = useState<Entry[]>([]);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [reload, setReload] = useState(0);
  const [editing, setEditing] = useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 30000);
    setLoading(true);
    setFailed(false);
    async function load() {
      try {
        const response = await apiFetch('/api/admin/mailboxes', { signal: controller.signal });
        if (!response.ok) throw new Error();
        const data = await response.json();
        if (!Array.isArray(data.mailboxes)) throw new Error();
        const mailboxes: MailboxRow[] = data.mailboxes;
        setEntries(mailboxes.map(mailbox => ({ mailbox })));
        // Publish each preview as it arrives, preserving individual retryable failures.
        await Promise.all(mailboxes.map(async mailbox => {
          let entry: Entry;
          try {
            const response = await apiFetch('/api/admin/mailboxes/signatures?id=' + encodeURIComponent(mailbox.id), { signal: controller.signal });
            if (!response.ok) throw new Error();
            const data = await response.json();
            if (!Array.isArray(data.identities)) throw new Error();
            entry = { mailbox, identities: data.identities };
          } catch {
            entry = { mailbox, failed: true };
          }
          if (!controller.signal.aborted) {
            setEntries(current => current.map(item => item.mailbox.id === mailbox.id ? entry : item));
          }
        }));
        if (controller.signal.aborted) throw new Error();
      } catch {
        if (!disposed) setFailed(true);
      } finally {
        clearTimeout(timeout);
        if (!disposed) setLoading(false);
      }
    }
    let disposed = false;
    void load();
    return () => { disposed = true; clearTimeout(timeout); controller.abort(); };
  }, [reload]);

  return <section className="space-y-4" aria-label={t('Account signatures', 'تواقيع الحسابات')}>
    <div className="flex items-center justify-between gap-3">
      <h2 className="text-lg font-semibold">{t('Account signatures', 'تواقيع الحسابات')}</h2>
      <Button variant="outline" disabled={loading || !!editing} onClick={() => setReload(value => value + 1)}>{t('Refresh', 'تحديث')}</Button>
    </div>
    {failed && <p role="alert" className="text-destructive">{t('Could not load all signatures. Refresh to retry.', 'تعذّر تحميل جميع التواقيع. اضغط تحديث للمحاولة مجدداً.')}</p>}
    {loading && <p role="status">{t('Loading account signatures…', 'جارٍ تحميل تواقيع الحسابات…')}</p>}
    {!loading && !failed && !entries.length && <p>{t('No mailboxes available.', 'لا توجد حسابات بريد متاحة.')}</p>}
    {entries.map(({ mailbox, identities, failed }) => <article key={mailbox.id} className="rounded-lg border border-border p-4 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div><p className="font-medium" dir="ltr">{mailbox.email}</p><p className="text-sm text-muted-foreground">{mailbox.displayName}</p></div>
        <Button variant="outline" disabled={!!editing} onClick={() => setEditing(mailbox.id)}>{t('Edit signature', 'تعديل أو حذف التوقيع')}</Button>
      </div>
      {failed && <p className="text-destructive">{t('Preview unavailable. Open the editor to retry.', 'تعذّرت المعاينة. افتح المحرر لإعادة المحاولة.')}</p>}
      {identities?.map(identity => <div key={identity.id}>
        {identities.length > 1 && <p className="text-sm mb-2" dir="ltr">{identity.email}</p>}
        <div className="overflow-auto rounded border border-border bg-background p-3">
          {identity.htmlSignature.trim()
            ? <div dangerouslySetInnerHTML={{ __html: sanitizeSignatureHtmlForDisplay(identity.htmlSignature) }} />
            : <p className="whitespace-pre-wrap text-sm">{identity.textSignature || t('No saved signature.', 'ماكو توقيع محفوظ.')}</p>}
        </div>
      </div>)}
      {identities?.length === 0 && <p>{t('No sending identities yet.', 'ماكو هويات إرسال بعد.')}</p>}
      {editing === mailbox.id && <MailboxSignatures mailbox={mailbox} onClose={() => setEditing(null)}
        onSaved={result => setEntries(current => current.map(item => item.mailbox.id === mailbox.id ? { mailbox, identities: result.identities } : item))} />}
    </article>)}
  </section>;
}
