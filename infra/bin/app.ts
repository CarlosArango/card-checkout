import { join } from 'node:path';
import { App } from 'aws-cdk-lib';
import { CardCheckoutStack } from '../lib/card-checkout-stack';
import { GithubOidcStack, REPOSITORY_SUBJECT } from '../lib/github-oidc-stack';

const app = new App();
const root = join(__dirname, '..', '..');
const env = { account: process.env.CDK_DEFAULT_ACCOUNT, region: 'us-east-1' };

const context = (name: string): string => {
  const value: unknown = app.node.tryGetContext(name);
  if (typeof value !== 'string' || value.trim() === '') {
    throw new Error(`Missing CDK context "${name}": pass it with -c ${name}=<value>`);
  }
  return value;
};

const paymentGateway = context('paymentGateway');
if (paymentGateway !== 'fake' && paymentGateway !== 'sandbox') {
  throw new Error('CDK context "paymentGateway" must be fake or sandbox');
}

new CardCheckoutStack(app, 'CardCheckoutStack', {
  env,
  apiCodeDir: join(root, 'build', 'api'),
  migrateCodeDir: join(root, 'build', 'migrate'),
  siteDir: join(root, '..', 'apps', 'frontend', 'dist'),
  paymentApiUrl: context('paymentApiUrl'),
  paymentGateway,
  budgetEmail: context('budgetEmail'),
});

new GithubOidcStack(app, 'CardCheckoutGithubOidc', {
  env,
  repositorySubject: REPOSITORY_SUBJECT,
  branch: 'main',
});
