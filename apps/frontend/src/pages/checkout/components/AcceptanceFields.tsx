import { Alert, Button, Checkbox, focusRing, Skeleton } from '../../../design-system';
import type { Acceptance } from '../hooks/useAcceptance';

export function AcceptanceFields({
  acceptance,
  disabled,
}: {
  acceptance: Acceptance;
  disabled: boolean;
}) {
  const { documents, failed, isFetching, reload } = acceptance;

  if (failed) {
    return (
      <div className="flex flex-col items-start gap-3">
        <Alert tone="error" title="We couldn't load the documents to accept" className="w-full">
          Check your connection and try again.
        </Alert>
        <Button variant="secondary" loading={isFetching} onClick={reload}>
          Retry
        </Button>
      </div>
    );
  }
  if (!documents) {
    return (
      <div aria-busy="true" className="flex flex-col gap-2">
        <Skeleton height={44} />
        <Skeleton height={44} />
      </div>
    );
  }
  return (
    <div className="flex flex-col gap-1">
      <Checkbox checked={acceptance.terms} onChange={acceptance.setTerms} disabled={disabled}>
        I accept the <DocumentLink href={documents.terms.url}>terms and conditions</DocumentLink>
      </Checkbox>
      <Checkbox
        checked={acceptance.personalData}
        onChange={acceptance.setPersonalData}
        disabled={disabled}
      >
        I authorize the{' '}
        <DocumentLink href={documents.personalData.url}>use of my personal data</DocumentLink>
      </Checkbox>
    </div>
  );
}

function DocumentLink({ href, children }: { href: string; children: string }) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className={`font-semibold text-ink underline ${focusRing}`}
    >
      {children}
    </a>
  );
}
