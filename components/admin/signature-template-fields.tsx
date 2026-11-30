'use client';

import { useEffect, useRef, useState } from 'react';
import { sanitizeSignatureHtml, sanitizeSignatureHtmlForDisplay } from '@/lib/email-sanitization';
import { textFromSignatureHtml } from '@/components/identity/signature-editor';
import { compactSignatureHtml } from '@/lib/compact-signature-html';
import { useAdminI18n } from './use-admin-i18n';

type Field = { node: Text | HTMLAnchorElement; kind: 'text' | 'link'; value: string };

/** Edit the template DOM directly: editor table defaults must never rewrite branded HTML. */
export function SignatureTemplateFields({ html, disabled, onChange }: {
  html: string; disabled: boolean; onChange: (html: string, text: string) => void;
}) {
  const { t } = useAdminI18n();
  const documentRef = useRef<Document | null>(null);
  const emitted = useRef<string | null>(null);
  const [fields, setFields] = useState<Field[]>([]);
  useEffect(() => {
    if (html === emitted.current) return;
    const doc = new DOMParser().parseFromString(sanitizeSignatureHtml(html), 'text/html');
    documentRef.current = doc;
    const walker = doc.createTreeWalker(doc.body, NodeFilter.SHOW_TEXT);
    const next: Field[] = [];
    let node: Node | null;
    while ((node = walker.nextNode())) {
      if (node.textContent?.trim()) next.push({ node: node as Text, kind: 'text', value: node.textContent });
    }
    doc.querySelectorAll<HTMLAnchorElement>('a[href]').forEach(node => next.push({ node, kind: 'link', value: node.getAttribute('href') || '' }));
    setFields(next);
  }, [html]);

  function change(index: number, value: string) {
    const field = fields[index];
    if (field.kind === 'text') field.node.textContent = value;
    else (field.node as HTMLAnchorElement).setAttribute('href', value);
    setFields(current => current.map((item, i) => i === index ? { ...item, value } : item));
    const result = compactSignatureHtml(documentRef.current!.body.innerHTML);
    emitted.current = result;
    onChange(result, textFromSignatureHtml(result));
  }

  return <div className="space-y-4">
    <p className="text-sm text-muted-foreground">{t('Edit the text and link destinations below. The logo and layout stay in place.', 'عدّل النصوص والروابط أدناه؛ يبقى الشعار والتنسيق بمكانهما. حدّث رابط البريد أو الهاتف أيضاً إذا غيّرت النص الظاهر.')}</p>
    <div className="overflow-x-auto rounded border p-3" aria-label={t('Signature preview', 'معاينة التوقيع')} dangerouslySetInnerHTML={{ __html: sanitizeSignatureHtmlForDisplay(html) }} />
    <div className="grid gap-3 sm:grid-cols-2">
      {fields.map((field, index) => <label key={index} className="min-w-0 text-sm">
        {field.kind === 'text' ? t('Text', 'النص') : t('Link destination', 'وجهة الرابط')} {index + 1}
        <input className="mt-1 block w-full rounded border border-input bg-background p-2" dir={field.kind === 'link' ? 'ltr' : 'auto'} value={field.value} disabled={disabled} onChange={event => change(index, event.target.value)} />
      </label>)}
    </div>
  </div>;
}
