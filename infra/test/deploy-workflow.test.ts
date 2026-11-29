import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const workflow = readFileSync(
  join(__dirname, '..', '..', '.github', 'workflows', 'deploy.yml'),
  'utf8',
);

const value = (name: string) => new RegExp(`^ +${name}: (.+)$`, 'm').exec(workflow)?.[1];

describe('deploy workflow', () => {
  it('builds the frontend with the gateway mode the API is deployed with', () => {
    expect(value('VITE_PAYMENT_GATEWAY')).toBe("${{ vars.PAYMENT_GATEWAY || 'fake' }}");
    expect(value('VITE_PAYMENT_GATEWAY')).toBe(value('PAYMENT_GATEWAY'));
  });

  it('builds the frontend with the sandbox URL the CSP allows', () => {
    expect(value('VITE_PAYMENT_API_URL')).toBe('${{ secrets.PAYMENT_API_URL }}');
    expect(value('VITE_PAYMENT_API_URL')).toBe(value('PAYMENT_API_URL'));
    expect(value('VITE_PAYMENT_PUBLIC_KEY')).toBe('${{ secrets.PAYMENT_PUBLIC_KEY }}');
  });
});
