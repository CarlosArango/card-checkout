import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const root = join(__dirname, '..', '..');
const { scripts } = JSON.parse(readFileSync(join(root, 'infra', 'package.json'), 'utf8')) as {
  scripts: Record<string, string>;
};

const readme = readFileSync(join(root, 'README.md'), 'utf8');
const infraCommands = readme
  .split('\n')
  .filter((line) => line.startsWith('pnpm --filter @card-checkout/infra '))
  .map((line) => {
    const [script = '', ...args] = line
      .replace('pnpm --filter @card-checkout/infra ', '')
      .replace(/^run /, '')
      .split(' ');
    return { script, args: args.join(' ') };
  });

describe('one-time setup commands', () => {
  it('documents bootstrap, the OIDC deploy and destroy', () => {
    expect(infraCommands.map(({ script }) => script)).toEqual([
      'bootstrap',
      'deploy:oidc',
      'destroy',
    ]);
  });

  it.each(['bootstrap', 'deploy:oidc', 'destroy'])(
    '%s passes every context value the app requires',
    (name) => {
      const command = infraCommands.find(({ script }) => script === name);
      for (const key of ['paymentGateway', 'paymentApiUrl', 'budgetEmail']) {
        expect(command?.args).toMatch(new RegExp(`-c ${key}=\\S`));
      }
    },
  );

  it.each(['bootstrap', 'deploy:oidc', 'destroy'])(
    '%s bundles the functions and compiles the app before calling cdk',
    (name) => {
      expect(scripts[name]).toMatch(/^pnpm bundle && pnpm build && cdk \w+/);
    },
  );
});
