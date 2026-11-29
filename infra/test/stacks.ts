import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { App } from 'aws-cdk-lib';
import { Template } from 'aws-cdk-lib/assertions';
import { CardCheckoutStack } from '../lib/card-checkout-stack';
import { GithubOidcStack, REPOSITORY_SUBJECT } from '../lib/github-oidc-stack';

const stubDir = (file: string): string => {
  const dir = mkdtempSync(join(tmpdir(), 'card-checkout-infra-'));
  writeFileSync(join(dir, file), 'exports.handler = async () => ({});');
  return dir;
};

export const SANDBOX_URL = 'https://sandbox.example.co/v1';

export const synthCardCheckout = (): Template => {
  const app = new App();
  const stack = new CardCheckoutStack(app, 'TestStack', {
    env: { account: '123456789012', region: 'us-east-1' },
    apiCodeDir: stubDir('index.js'),
    migrateCodeDir: stubDir('index.js'),
    siteDir: stubDir('index.html'),
    paymentApiUrl: SANDBOX_URL,
    paymentGateway: 'fake',
    budgetEmail: 'alerts@example.com',
  });
  return Template.fromStack(stack);
};

export const synthGithubOidc = (): Template => {
  const app = new App();
  return Template.fromStack(
    new GithubOidcStack(app, 'TestOidc', {
      env: { account: '123456789012', region: 'us-east-1' },
      repositorySubject: REPOSITORY_SUBJECT,
      branch: 'main',
    }),
  );
};
