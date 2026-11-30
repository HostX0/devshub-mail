'use client';

import { MailboxSignatureDirectory } from '@/components/admin/mailbox-signature-directory';
import { OrgPage } from '@/components/admin/org/org-page';
import { useOrgPolicyDraft } from '@/components/admin/org/use-org-policy-draft';
import { SignatureSection } from '@/components/admin/org/sections/signature-section';

export function OrgSignaturesPage() {
  const draft = useOrgPolicyDraft('org-signatures');
  return (
    <OrgPage pageId="org-signatures" draft={draft} beforePolicy={<MailboxSignatureDirectory />}>
      <SignatureSection draft={draft} />
    </OrgPage>
  );
}
