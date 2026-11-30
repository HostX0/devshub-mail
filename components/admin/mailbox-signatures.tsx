'use client';

import { useEffect, useState } from 'react';
import { apiFetch } from '@/lib/browser-navigation';
import { useAdminI18n } from '@/components/admin/use-admin-i18n';
import { Button } from '@/components/ui/button';
import { SignatureEditor, signatureBytes, SIGNATURE_MAX_BYTES } from '@/components/identity/signature-editor';
import type { MailboxRow } from '@/lib/stalwart/mailbox-management';
import { CopyMailboxSignature } from './copy-mailbox-signature';
import { SignatureTemplateFields } from './signature-template-fields';

type Signature = { id: string; email: string; name: string; htmlSignature: string; textSignature: string };
type Signatures = { state: string; identities: Signature[] };

export function MailboxSignatures({ mailbox, onClose, onSaved }: { mailbox: MailboxRow; onClose: () => void; onSaved?: (data: Signatures) => void }) {
  const { t } = useAdminI18n();
  const [data, setData] = useState<Signatures | null>(null);
  const [selected, setSelected] = useState('');
  const [html, setHtml] = useState('');
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [saved, setSaved] = useState(false);
  const [reload, setReload] = useState(0);

  function select(identity: Signature) {
    setSelected(identity.id);
    setHtml(identity.htmlSignature);
    setText(identity.textSignature);
    setSaved(false);
  }

  useEffect(() => {
    const controller = new AbortController();
    setData(null);
    setError('');
    void apiFetch('/api/admin/mailboxes/signatures?id=' + encodeURIComponent(mailbox.id), { signal: controller.signal })
      .then(async response => {
        if (!response.ok) throw new Error();
        const result: Signatures = await response.json();
        if (controller.signal.aborted) return;
        setData(result);
        if (result.identities[0]) select(result.identities[0]);
      })
      .catch(() => {
        if (!controller.signal.aborted) setError(t('Could not load signatures. Retry.', 'تعذّر تحميل التواقيع. أعد المحاولة.'));
      });
    return () => controller.abort();
  }, [mailbox.id, reload, t]);

  const original = data?.identities.find(identity => identity.id === selected);
  const dirty = !!original && (html !== original.htmlSignature || text !== original.textSignature);
  const preserveLayout = /<(?:table|img)\b/i.test(html);
  const bytes = preserveLayout ? Math.max(new TextEncoder().encode(html).length, new TextEncoder().encode(text).length) : signatureBytes(html, text, false);
  const tooLarge = bytes > SIGNATURE_MAX_BYTES;

  async function save() {
    if (!data || !original || busy) return;
    setBusy(true);
    setError('');
    setSaved(false);
    try {
      const response = await apiFetch('/api/admin/mailboxes/signatures', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: mailbox.id, identityId: selected, state: data.state, htmlSignature: html, textSignature: text }),
      });
      if (!response.ok) throw new Error();
      const result: Signatures = await response.json();
      setData(result);
      const updated = result.identities.find(identity => identity.id === selected);
      if (updated) select(updated);
      setSaved(true);
      onSaved?.(result);
    } catch {
      setError(t('Could not save. Check the signature size, or reload if another person changed it.', 'تعذّر الحفظ. تحقّق من حجم التوقيع، أو أعد تحميله إذا عدّله شخص آخر.'));
    } finally { setBusy(false); }
  }

  return <section className="rounded-lg border border-border bg-background p-4 space-y-4" aria-label={t('Mailbox signatures', 'تواقيع البريد')}>
    <h2 className="font-semibold">{t('Signatures', 'التواقيع')} — <span dir="ltr">{mailbox.email}</span></h2>
    {error && <p role="alert" className="text-destructive">{error}</p>}
    {saved && <p role="status">{t('Signature saved. It will sync when the mailbox is opened or its tab is revisited.', 'تم حفظ التوقيع. يتزامن عند فتح البريد أو الرجوع إلى تبويبه.')}</p>}
    {!data && !error && <p role="status">{t('Loading signatures…', 'جارٍ تحميل التواقيع…')}</p>}
    {data && !data.identities.length && <p>{t('This mailbox has no sending identity yet. Open the mailbox once to initialize it.', 'هذا البريد ما عنده هوية إرسال بعد. افتح البريد مرة لتهيئته.')}</p>}
    {!!data?.identities.length && <>
      <label className="block">{t('Sending address', 'عنوان الإرسال')}
        <select className="mt-2 block w-full rounded border border-input bg-background p-2" dir="ltr" value={selected} disabled={busy || dirty}
          onChange={event => { const identity = data.identities.find(item => item.id === event.target.value); if (identity) select(identity); }}>
          {data.identities.map(identity => <option key={identity.id} value={identity.id}>{identity.email}</option>)}
        </select>
      </label>
      <CopyMailboxSignature disabled={busy} onCopy={source => {
        setHtml(source.htmlSignature); setText(source.textSignature); setSaved(false); setError('');
      }} />
      {preserveLayout ? <>
        <SignatureTemplateFields html={html} disabled={busy} onChange={(nextHtml, nextText) => {
          setHtml(nextHtml); setText(nextText); setSaved(false);
        }} />
        {tooLarge && <p role="alert" className="text-destructive">{t('The signature is too long. Shorten the details before saving.', 'التوقيع تجاوز الحجم المسموح. اختصر التفاصيل قبل الحفظ.')}</p>}
      </> : <SignatureEditor html={html} text={text} plainOnly={false} disabled={busy} onChange={change => {
        if (change.htmlSignature !== undefined) setHtml(change.htmlSignature);
        if (change.textSignature !== undefined) setText(change.textSignature);
        setSaved(false);
      }} />}
      <div className="flex flex-wrap gap-2">
        <Button onClick={() => void save()} disabled={busy || !dirty || tooLarge}>{t('Save signature', 'حفظ التوقيع')}</Button>
        <Button variant="outline" disabled={busy} onClick={() => { setHtml(''); setText(''); setSaved(false); }}>{t('Clear signature', 'مسح التوقيع')}</Button>
        <Button variant="outline" disabled={busy || !dirty} onClick={() => { if (original) select(original); }}>{t('Undo changes', 'تراجع عن التعديلات')}</Button>
      </div>
    </>}
    <div className="flex gap-2">
      <Button variant="outline" disabled={busy || dirty} onClick={() => setReload(value => value + 1)}>{t('Reload', 'إعادة تحميل')}</Button>
      <Button variant="outline" disabled={busy || dirty} onClick={onClose}>{t('Close', 'إغلاق')}</Button>
    </div>
  </section>;
}
