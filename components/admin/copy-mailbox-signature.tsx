'use client';

import { useEffect, useState } from 'react';
import { apiFetch } from '@/lib/browser-navigation';
import type { MailboxRow } from '@/lib/stalwart/mailbox-management';
import { Button } from '@/components/ui/button';
import { useAdminI18n } from './use-admin-i18n';

type Source = { id: string; email: string; htmlSignature: string; textSignature: string };
export function CopyMailboxSignature({ disabled, onCopy }: { disabled: boolean; onCopy: (source: Source) => void }) {
  const { t } = useAdminI18n();
  const [open, setOpen] = useState(false);
  const [accounts, setAccounts] = useState<MailboxRow[]>([]);
  const [account, setAccount] = useState('');
  const [sources, setSources] = useState<Source[]>([]);
  const [selected, setSelected] = useState('');
  const [loading, setLoading] = useState(false);
  const [failed, setFailed] = useState(false);
  const [retry, setRetry] = useState(0);
  useEffect(() => {
    if (!open) return;
    const controller = new AbortController();
    setLoading(true); setFailed(false); setSources([]); setSelected('');
    const path = account ? '/api/admin/mailboxes/signatures?id=' + encodeURIComponent(account) : '/api/admin/mailboxes';
    void apiFetch(path, { signal: controller.signal }).then(async response => {
      if (!response.ok) throw new Error();
      const data = await response.json();
      if (controller.signal.aborted) return;
      if (!account) setAccounts(data.mailboxes);
      else {
        const available = (data.identities as Source[]).filter(source => source.htmlSignature.trim() || source.textSignature.trim());
        setSources(available); setSelected(available[0]?.id || '');
      }
    }).catch(() => { if (!controller.signal.aborted) setFailed(true); })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [open, account, retry]);
  const source = sources.find(item => item.id === selected);
  return <div className="space-y-3 rounded border p-3">
    <Button variant="outline" disabled={disabled} onClick={() => setOpen(value => !value)} aria-expanded={open}>{t('Copy signature from another email', 'نسخ توقيع من إيميل آخر')}</Button>
    {open && <>
      <p className="text-sm text-muted-foreground">{t('Copy the original formatting into this draft, then edit and save. The source email is unchanged.', 'ينسخ التنسيق الأصلي إلى المسودة الحالية. عدّل التفاصيل ثم احفظ؛ توقيع الإيميل المصدر يبقى مثل ما هو.')}</p>
      <label className="block text-sm">{t('Source email', 'الإيميل المصدر')}
        <select dir="ltr" className="mt-1 block w-full rounded border bg-background p-2" disabled={disabled || loading} value={account} onChange={event => setAccount(event.target.value)}>
          <option value="">{t('Choose an email', 'اختر إيميلاً')}</option>
          {accounts.map(item => <option key={item.id} value={item.id}>{item.email}</option>)}
        </select>
      </label>
      {sources.length > 1 && <label className="block text-sm">{t('Source signature', 'التوقيع المصدر')}
        <select dir="ltr" className="mt-1 block w-full rounded border bg-background p-2" disabled={disabled} value={selected} onChange={event => setSelected(event.target.value)}>
          {sources.map(item => <option key={item.id} value={item.id}>{item.email}</option>)}
        </select>
      </label>}
      {loading && <p role="status">{t('Loading…', 'جارٍ التحميل…')}</p>}
      {failed && <div role="alert">{t('Could not load signatures.', 'تعذّر تحميل التواقيع.')} <Button variant="outline" onClick={() => setRetry(value => value + 1)}>{t('Retry', 'أعد المحاولة')}</Button></div>}
      {account && !loading && !failed && !sources.length && <p>{t('This email has no saved signature.', 'هذا الإيميل ما عنده توقيع محفوظ.')}</p>}
      <Button disabled={disabled || loading || !source} onClick={() => { if (source) { onCopy(source); setOpen(false); } }}>{t('Use a copy of this signature', 'استخدام نسخة من هذا التوقيع')}</Button>
    </>}
  </div>;
}
