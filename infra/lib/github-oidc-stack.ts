import { CfnOutput, Stack } from 'aws-cdk-lib';
import type { StackProps } from 'aws-cdk-lib';
import {
  OidcProviderNative,
  PolicyStatement,
  Role,
  WebIdentityPrincipal,
} from 'aws-cdk-lib/aws-iam';
import type { Construct } from 'constructs';

/** GitHub's immutable subject for this repository: its `sub_claim_prefix` without `repo:`. */
export const REPOSITORY_SUBJECT = 'CarlosArango@4949126/card-checkout@1475518702';

export type GithubOidcStackProps = StackProps & {
  /** The repository allowed to deploy, as `owner@owner-id/name@repository-id`. */
  readonly repositorySubject: string;
  readonly branch: string;
};

/** One-time stack, deployed by hand: the role GitHub Actions assumes to run `cdk deploy`. */
export class GithubOidcStack extends Stack {
  constructor(scope: Construct, id: string, props: GithubOidcStackProps) {
    super(scope, id, props);

    const provider = new OidcProviderNative(this, 'GithubProvider', {
      url: 'https://token.actions.githubusercontent.com',
      clientIds: ['sts.amazonaws.com'],
    });

    const role = new Role(this, 'DeployRole', {
      description: `Deploys card-checkout from ${props.repositorySubject}, branch ${props.branch}`,
      assumedBy: new WebIdentityPrincipal(provider.oidcProviderArn, {
        StringEquals: {
          'token.actions.githubusercontent.com:aud': 'sts.amazonaws.com',
          'token.actions.githubusercontent.com:sub': `repo:${props.repositorySubject}:ref:refs/heads/${props.branch}`,
        },
      }),
    });
    // CDK's bootstrap roles do the deploy; this role may only assume them.
    role.addToPolicy(
      new PolicyStatement({
        actions: ['sts:AssumeRole'],
        resources: [`arn:${this.partition}:iam::${this.account}:role/cdk-hnb659fds-*`],
      }),
    );

    new CfnOutput(this, 'DeployRoleArn', { value: role.roleArn });
  }
}
