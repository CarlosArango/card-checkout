import { Match } from 'aws-cdk-lib/assertions';
import { synthGithubOidc } from './stacks';

describe('GithubOidcStack', () => {
  const template = synthGithubOidc();

  it('trusts GitHub OIDC only for the main branch of this repository', () => {
    template.hasResourceProperties('AWS::IAM::OIDCProvider', {
      Url: 'https://token.actions.githubusercontent.com',
      ClientIdList: ['sts.amazonaws.com'],
    });
    template.hasResourceProperties('AWS::IAM::Role', {
      AssumeRolePolicyDocument: {
        Statement: [
          Match.objectLike({
            Action: 'sts:AssumeRoleWithWebIdentity',
            Condition: {
              StringEquals: {
                'token.actions.githubusercontent.com:aud': 'sts.amazonaws.com',
                'token.actions.githubusercontent.com:sub':
                  'repo:CarlosArango@4949126/card-checkout@1475518702:ref:refs/heads/main',
              },
            },
          }),
        ],
      },
    });
  });

  it('may only assume the CDK bootstrap roles', () => {
    template.hasResourceProperties('AWS::IAM::Policy', {
      PolicyDocument: {
        Statement: [
          {
            Action: 'sts:AssumeRole',
            Effect: 'Allow',
            Resource: {
              'Fn::Join': [
                '',
                Match.arrayWith([Match.stringLikeRegexp(':role/cdk-hnb659fds-\\*$')]),
              ],
            },
          },
        ],
      },
    });
  });

  it('outputs the deploy role ARN', () => {
    template.hasOutput('DeployRoleArn', Match.anyValue());
  });
});
