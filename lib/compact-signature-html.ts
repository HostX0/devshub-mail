import { sanitizeSignatureHtml } from './email-sanitization';

/** Compact safe HTML without changing DOM structure, text, attributes or styling. */
export function compactSignatureHtml(html: string): string {
  const doc = new DOMParser().parseFromString(sanitizeSignatureHtml(html), 'text/html');
  const escape = (value: string) => value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  function serialize(node: Node): string {
    if (node.nodeType === Node.TEXT_NODE) return escape(node.textContent || '');
    if (node.nodeType !== Node.ELEMENT_NODE) return '';
    const element = node as Element;
    const tag = element.tagName.toLowerCase();
    const attrs = Array.from(element.attributes).map(attr => {
      const value = escape(attr.value).replace(/"/g, '&quot;');
      return ' ' + attr.name + '=' + (/^[^\s"'`=<>]+$/.test(attr.value) ? value : '"' + value + '"');
    }).join('');
    const start = '<' + tag + attrs + '>';
    return tag === 'img' || tag === 'br' ? start : start + Array.from(node.childNodes).map(serialize).join('') + '</' + tag + '>';
  }
  return Array.from(doc.body.childNodes).map(serialize).join('');
}
