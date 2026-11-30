import { Match } from 'aws-cdk-lib/assertions';
import type { Template } from 'aws-cdk-lib/assertions';
import { SANDBOX_URL, synthCardCheckout } from './stacks';

type Resource = { Properties: Record<string, unknown> };

const only = (template: Template, type: string): Resource => {
  const resources = Object.values(template.findResources(type)) as Resource[];
  expect(resources).toHaveLength(1);
  return resources[0]!;
};

type SecurityHeaders = {
  ContentSecurityPolicy: { ContentSecurityPolicy: string };
  StrictTransportSecurity: Record<string, unknown>;
  ContentTypeOptions: Record<string, unknown>;
  ReferrerPolicy: { ReferrerPolicy: string };
  FrameOptions: { FrameOption: string };
};

const CACHING_DISABLED = '4135ea2d-6df8-44a3-9df3-4b5a84be39ad';
const ALL_VIEWER_EXCEPT_HOST = 'b689b0a8-53d0-40ab-baf2-68738e2966ac';

describe('CardCheckoutStack', () => {
  let template: Template;

  beforeAll(() => {
    template = synthCardCheckout();
  });

  const distributionConfig = () =>
    only(template, 'AWS::CloudFront::Distribution').Properties.DistributionConfig as {
      DefaultCacheBehavior: Record<string, unknown>;
      CacheBehaviors: Record<string, unknown>[];
      CustomErrorResponses?: unknown;
    };

  describe('one HTTPS origin', () => {
    it('routes /api/* to the HTTP API without caching and with every method', () => {
      const [api] = distributionConfig().CacheBehaviors;
      expect(api).toMatchObject({
        PathPattern: '/api/*',
        CachePolicyId: CACHING_DISABLED,
        OriginRequestPolicyId: ALL_VIEWER_EXCEPT_HOST,
        AllowedMethods: ['GET', 'HEAD', 'OPTIONS', 'PUT', 'PATCH', 'POST', 'DELETE'],
        ViewerProtocolPolicy: 'redirect-to-https',
      });
      expect(api).not.toHaveProperty('FunctionAssociations');
    });

    it('redirects HTTP to HTTPS and rewrites client routes on the frontend behavior', () => {
      expect(distributionConfig().DefaultCacheBehavior).toMatchObject({
        ViewerProtocolPolicy: 'redirect-to-https',
        FunctionAssociations: [
          { EventType: 'viewer-request', FunctionARN: expect.anything() as unknown },
        ],
      });
    });

    it('lets API 404s through: no error response replaces them with index.html', () => {
      expect(distributionConfig().CustomErrorResponses).toBeUndefined();
    });
  });

  it('sends security headers with a CSP that only connects to itself and the sandbox', () => {
    const { ResponseHeadersPolicyConfig: config } = only(
      template,
      'AWS::CloudFront::ResponseHeadersPolicy',
    ).Properties as { ResponseHeadersPolicyConfig: { SecurityHeadersConfig: SecurityHeaders } };
    const headers = config.SecurityHeadersConfig;

    const csp = headers.ContentSecurityPolicy.ContentSecurityPolicy;
    expect(csp).toContain(`connect-src 'self' ${new URL(SANDBOX_URL).origin};`);
    expect(csp).toContain("frame-ancestors 'none'");
    expect(csp).not.toContain('unsafe');
    expect(headers.StrictTransportSecurity).toMatchObject({
      AccessControlMaxAgeSec: 63072000,
      IncludeSubdomains: true,
    });
    expect(headers.ContentTypeOptions).toEqual({ Override: true });
    expect(headers.ReferrerPolicy.ReferrerPolicy).toBe('strict-origin-when-cross-origin');
    expect(headers.FrameOptions.FrameOption).toBe('DENY');
    expect(distributionConfig().DefaultCacheBehavior.ResponseHeadersPolicyId).toBeDefined();
  });

  it('keeps the frontend bucket private, readable only by CloudFront', () => {
    template.hasResourceProperties('AWS::S3::Bucket', {
      PublicAccessBlockConfiguration: {
        BlockPublicAcls: true,
        BlockPublicPolicy: true,
        IgnorePublicAcls: true,
        RestrictPublicBuckets: true,
      },
    });
    template.hasResourceProperties('AWS::S3::BucketPolicy', {
      PolicyDocument: {
        Statement: Match.arrayWith([
          Match.objectLike({
            Action: 's3:GetObject',
            Principal: { Service: 'cloudfront.amazonaws.com' },
            Condition: { StringEquals: { 'AWS:SourceArn': Match.anyValue() } },
          }),
        ]),
      },
    });
    template.resourceCountIs('AWS::CloudFront::OriginAccessControl', 1);
  });

  it('keeps the files of earlier builds, which open pages may still download', () => {
    expect(only(template, 'Custom::CDKBucketDeployment').Properties.Prune).toBe(false);
  });

  it('keeps the database private, reachable on 5432 only from the functions', () => {
    template.hasResourceProperties('AWS::RDS::DBInstance', {
      PubliclyAccessible: false,
      Engine: 'postgres',
      DBInstanceClass: 'db.t4g.micro',
      MasterUserPassword: Match.anyValue(),
    });
    template.resourceCountIs('AWS::SecretsManager::Secret', 1);
    template.hasResourceProperties('AWS::EC2::SecurityGroupIngress', {
      FromPort: 5432,
      ToPort: 5432,
      SourceSecurityGroupId: Match.anyValue(),
    });
    const dbGroup = Object.values(template.findResources('AWS::EC2::SecurityGroup')).find((g) =>
      String((g as Resource).Properties.GroupDescription).startsWith('PostgreSQL'),
    ) as Resource;
    expect(dbGroup.Properties.SecurityGroupIngress).toBeUndefined();
  });

  describe('functions', () => {
    const functions = () =>
      Object.values(template.findResources('AWS::Lambda::Function')).filter(
        (f) =>
          'DATABASE_SECRET_ARN' in
          (((f as Resource).Properties.Environment as { Variables?: object } | undefined)
            ?.Variables ?? {}),
      ) as Resource[];

    it('hold secret and parameter names in their environment, never values', () => {
      expect(functions()).toHaveLength(2);
      for (const fn of functions()) {
        const variables = (fn.Properties.Environment as { Variables: Record<string, unknown> })
          .Variables;
        expect(variables).toMatchObject({
          DATABASE_SECRET_ARN: { Ref: expect.any(String) as string },
          PAYMENT_PARAMETERS_PATH: '/card-checkout/payment',
          PAYMENT_GATEWAY: 'fake',
          DATABASE_POOL_SIZE: '1',
        });
        for (const name of [
          'DATABASE_URL',
          'PAYMENT_PRIVATE_KEY',
          'PAYMENT_INTEGRITY_SECRET',
          'PAYMENT_EVENTS_SECRET',
        ]) {
          expect(variables).not.toHaveProperty(name);
        }
        expect(fn.Properties).toMatchObject({ Runtime: 'nodejs24.x', Architectures: ['arm64'] });
      }
    });

    it('may each read only the database secret and the payment parameters path', () => {
      const readers = template.findResources('AWS::IAM::Policy', {
        Properties: {
          PolicyDocument: {
            Statement: Match.arrayWith([
              Match.objectLike({
                Action: ['secretsmanager:GetSecretValue', 'secretsmanager:DescribeSecret'],
              }),
              Match.objectLike({
                Action: 'ssm:GetParametersByPath',
                Resource: {
                  'Fn::Join': [
                    '',
                    Match.arrayWith([Match.stringLikeRegexp(':parameter/card-checkout/payment$')]),
                  ],
                },
              }),
            ]),
          },
        },
      });
      // Both the API and the migrate function load their config through loadAwsEnv.
      expect(Object.keys(readers)).toHaveLength(2);
    });

    it('runs migrations as a deploy trigger after the database', () => {
      const triggers = Object.values(template.findResources('Custom::Trigger'));
      expect(triggers).toHaveLength(1);
      const trigger = triggers[0] as { DependsOn?: string[] };
      const [databaseId] = Object.keys(template.findResources('AWS::RDS::DBInstance'));
      expect(trigger.DependsOn).toEqual(expect.arrayContaining([databaseId]));
    });
  });

  it('throttles the HTTP API', () => {
    template.hasResourceProperties('AWS::ApiGatewayV2::Stage', {
      StageName: '$default',
      AutoDeploy: true,
      DefaultRouteSettings: { ThrottlingRateLimit: 20, ThrottlingBurstLimit: 40 },
    });
  });

  describe('NAT instance', () => {
    type WithDependencies = { DependsOn?: string[] };

    it('is the only way out, with 1 GB of memory, and there is no NAT gateway', () => {
      template.resourceCountIs('AWS::EC2::NatGateway', 0);
      expect(only(template, 'AWS::EC2::Instance').Properties.InstanceType).toBe('t4g.micro');
    });

    it('accepts traffic only from inside the VPC', () => {
      const [vpcId] = Object.keys(template.findResources('AWS::EC2::VPC'));
      const groupIds = only(template, 'AWS::EC2::Instance').Properties.SecurityGroupIds as {
        'Fn::GetAtt': [string, string];
      }[];
      expect(groupIds).toHaveLength(1);
      const groupId = groupIds[0]!['Fn::GetAtt'][0];
      const group = template.findResources('AWS::EC2::SecurityGroup')[groupId] as Resource;

      expect(group.Properties.SecurityGroupIngress).toEqual([
        expect.objectContaining({ CidrIp: { 'Fn::GetAtt': [vpcId, 'CidrBlock'] } }),
      ]);
      const addedRules = Object.values(
        template.findResources('AWS::EC2::SecurityGroupIngress'),
      ) as Resource[];
      for (const rule of addedRules) {
        expect(rule.Properties.GroupId).not.toEqual({ 'Fn::GetAtt': [groupId, 'GroupId'] });
      }
    });

    it('is created after its internet route and deleted before the gateway attachment', () => {
      const instance = only(template, 'AWS::EC2::Instance') as Resource & WithDependencies;
      const [attachmentId] = Object.keys(template.findResources('AWS::EC2::VPCGatewayAttachment'));
      const { SubnetId: subnet } = instance.Properties;
      const associations = Object.values(
        template.findResources('AWS::EC2::SubnetRouteTableAssociation', {
          Properties: { SubnetId: subnet },
        }),
      ) as Resource[];
      expect(associations).toHaveLength(1);
      const routes = Object.entries(
        template.findResources('AWS::EC2::Route', {
          Properties: {
            RouteTableId: associations[0]!.Properties.RouteTableId,
            DestinationCidrBlock: '0.0.0.0/0',
          },
        }),
      ) as [string, WithDependencies][];
      expect(routes).toHaveLength(1);
      const [routeId, route] = routes[0]!;

      expect(instance.DependsOn).toContain(routeId);
      expect(route.DependsOn).toContain(attachmentId);
    });
  });

  it('alerts by email at 80% of a USD 30 monthly budget', () => {
    template.hasResourceProperties('AWS::Budgets::Budget', {
      Budget: { BudgetType: 'COST', TimeUnit: 'MONTHLY', BudgetLimit: { Amount: 30, Unit: 'USD' } },
      NotificationsWithSubscribers: [
        {
          Notification: {
            NotificationType: 'ACTUAL',
            ComparisonOperator: 'GREATER_THAN',
            Threshold: 80,
            ThresholdType: 'PERCENTAGE',
          },
          Subscribers: [{ SubscriptionType: 'EMAIL', Address: 'alerts@example.com' }],
        },
      ],
    });
  });

  it('outputs the site and API docs URLs', () => {
    template.hasOutput('SiteUrl', Match.anyValue());
    template.hasOutput('ApiDocsUrl', Match.anyValue());
  });
});
