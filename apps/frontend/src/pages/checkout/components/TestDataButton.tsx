import { Button } from '../../../design-system';

/** Names the test modes, so a mode added later doesn't show the button by accident. */
const isTestMode = (kind: string) => kind === 'sandbox' || kind === 'fake';

export function TestDataButton({ onClick }: { onClick: () => void }) {
  if (!isTestMode(__PAYMENT__.kind)) return null;
  return (
    <Button variant="secondary" fullWidth onClick={onClick}>
      Fill with test data
    </Button>
  );
}
