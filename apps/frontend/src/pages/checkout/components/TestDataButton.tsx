import { Button } from '../../../design-system';

/** Names the test modes, so a mode added later doesn't show the button by accident. */
const isTestMode = (kind: string) => kind === 'sandbox' || kind === 'fake';

export function TestDataButton({ onClick }: { onClick: () => void }) {
  if (!isTestMode(__PAYMENT__.kind)) return null;
  return (
    <Button variant="secondary" className="min-h-11! shrink-0 px-4! text-sm!" onClick={onClick}>
      Fill with test data
    </Button>
  );
}
