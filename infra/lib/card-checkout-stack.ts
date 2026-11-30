import { CfnOutput, Duration, Fn, RemovalPolicy, Stack } from 'aws-cdk-lib';
import type { StackProps } from 'aws-cdk-lib';
import { HttpApi, HttpStage } from 'aws-cdk-lib/aws-apigatewayv2';
import { HttpLambdaIntegration } from 'aws-cdk-lib/aws-apigatewayv2-integrations';
import { CfnBudget } from 'aws-cdk-lib/aws-budgets';
import * as cloudfront from 'aws-cdk-lib/aws-cloudfront';
import { HttpOrigin, S3BucketOrigin } from 'aws-cdk-lib/aws-cloudfront-origins';
import * as ec2 from 'aws-cdk-lib/aws-ec2';
import { PolicyStatement } from 'aws-cdk-lib/aws-iam';
import * as lambda from 'aws-cdk-lib/aws-lambda';
import * as rds from 'aws-cdk-lib/aws-rds';
import { BlockPublicAccess, Bucket, BucketEncryption } from 'aws-cdk-lib/aws-s3';
import { BucketDeployment, Source } from 'aws-cdk-lib/aws-s3-deployment';
import { TriggerFunction } from 'aws-cdk-lib/triggers';
import type { Construct } from 'constructs';
import { SPA_FALLBACK_CODE } from './spa-fallback';

export type CardCheckoutStackProps = StackProps & {
  /** Directory holding the bundled API function (`index.js`). */
  readonly apiCodeDir: string;
  /** Directory holding the bundled migrate function (`index.js`). */
  readonly migrateCodeDir: string;
  /** The frontend build (`apps/frontend/dist`), built with `VITE_API_URL=/api/v1`. */
  readonly siteDir: string;
  /** The payment gateway sandbox base URL: allowed by the CSP and passed to the API. */
  readonly paymentApiUrl: string;
  /** `fake` until the sandbox keys are stored in SSM. */
  readonly paymentGateway: 'fake' | 'sandbox';
  readonly budgetEmail: string;
};

export const PAYMENT_PARAMETERS_PATH = '/card-checkout/payment';
const DATABASE_NAME = 'card_checkout';

export class CardCheckoutStack extends Stack {
  constructor(scope: Construct, id: string, props: CardCheckoutStackProps) {
    super(scope, id, props);

    // Network: a NAT instance instead of a NAT Gateway (≈ USD 10 vs 37 a month).
    const nat = ec2.NatProvider.instanceV2({
      instanceType: ec2.InstanceType.of(ec2.InstanceClass.T4G, ec2.InstanceSize.MICRO),
      defaultAllowedTraffic: ec2.NatTrafficDirection.OUTBOUND_ONLY,
    });
    const vpc = new ec2.Vpc(this, 'Vpc', {
      maxAzs: 2,
      natGateways: 1,
      natGatewayProvider: nat,
      subnetConfiguration: [
        { name: 'public', subnetType: ec2.SubnetType.PUBLIC },
        { name: 'private', subnetType: ec2.SubnetType.PRIVATE_WITH_EGRESS },
      ],
    });
    nat.connections.allowFrom(ec2.Peer.ipv4(vpc.vpcCidrBlock), ec2.Port.allTraffic());
    // Its setup needs the internet, and the gateway can't detach while the instance has an address.
    for (const instance of nat.gatewayInstances) {
      instance.node.addDependency(vpc.publicSubnets[0]!.internetConnectivityEstablished);
    }

    const functionsSecurityGroup = new ec2.SecurityGroup(this, 'FunctionsSecurityGroup', {
      vpc,
      description: 'API and migrate functions',
    });
    const databaseSecurityGroup = new ec2.SecurityGroup(this, 'DatabaseSecurityGroup', {
      vpc,
      description: 'PostgreSQL, reachable only from the functions',
      allowAllOutbound: false,
    });
    databaseSecurityGroup.addIngressRule(
      functionsSecurityGroup,
      ec2.Port.tcp(5432),
      'PostgreSQL from the functions',
    );

    const database = new rds.DatabaseInstance(this, 'Database', {
      engine: rds.DatabaseInstanceEngine.postgres({ version: rds.PostgresEngineVersion.VER_18_3 }),
      instanceType: ec2.InstanceType.of(ec2.InstanceClass.T4G, ec2.InstanceSize.MICRO),
      vpc,
      vpcSubnets: { subnetType: ec2.SubnetType.PRIVATE_WITH_EGRESS },
      securityGroups: [databaseSecurityGroup],
      credentials: rds.Credentials.fromGeneratedSecret('app'),
      databaseName: DATABASE_NAME,
      allocatedStorage: 20,
      storageType: rds.StorageType.GP3,
      storageEncrypted: true,
      multiAz: false,
      publiclyAccessible: false,
      backupRetention: Duration.days(1),
      deletionProtection: false,
      removalPolicy: RemovalPolicy.DESTROY,
    });
    const databaseSecret = database.secret!;

    const functionDefaults = {
      runtime: lambda.Runtime.NODEJS_24_X,
      architecture: lambda.Architecture.ARM_64,
      handler: 'index.handler',
      memorySize: 512,
      vpc,
      vpcSubnets: { subnetType: ec2.SubnetType.PRIVATE_WITH_EGRESS },
      securityGroups: [functionsSecurityGroup],
      environment: {
        NODE_OPTIONS: '--enable-source-maps',
        DATABASE_SECRET_ARN: databaseSecret.secretArn,
        DATABASE_POOL_SIZE: '1',
        BASE_FEE_IN_CENTS: '250000',
        DELIVERY_FEE_IN_CENTS: '800000',
        PAYMENT_GATEWAY: props.paymentGateway,
        PAYMENT_API_URL: props.paymentApiUrl,
        PAYMENT_PARAMETERS_PATH,
      },
    };

    const api = new lambda.Function(this, 'ApiFunction', {
      ...functionDefaults,
      code: lambda.Code.fromAsset(props.apiCodeDir),
      timeout: Duration.seconds(15),
    });

    // Runs after the database exists, and again whenever the bundle (and so the migrations) changes.
    const migrate = new TriggerFunction(this, 'MigrateFunction', {
      ...functionDefaults,
      code: lambda.Code.fromAsset(props.migrateCodeDir),
      timeout: Duration.minutes(2),
      executeAfter: [database],
    });

    // Both functions load their config through loadAwsEnv: the secret, then the payment parameters.
    const readPaymentParameters = new PolicyStatement({
      actions: ['ssm:GetParametersByPath'],
      resources: [
        Stack.of(this).formatArn({
          service: 'ssm',
          resource: 'parameter',
          resourceName: PAYMENT_PARAMETERS_PATH.slice(1),
        }),
      ],
    });
    for (const fn of [api, migrate]) {
      databaseSecret.grantRead(fn);
      fn.addToRolePolicy(readPaymentParameters);
    }

    const httpApi = new HttpApi(this, 'HttpApi', {
      createDefaultStage: false,
      defaultIntegration: new HttpLambdaIntegration('ApiIntegration', api),
    });
    new HttpStage(this, 'HttpApiStage', {
      httpApi,
      autoDeploy: true,
      throttle: { rateLimit: 20, burstLimit: 40 },
    });

    const site = new Bucket(this, 'SiteBucket', {
      blockPublicAccess: BlockPublicAccess.BLOCK_ALL,
      encryption: BucketEncryption.S3_MANAGED,
      enforceSSL: true,
      removalPolicy: RemovalPolicy.DESTROY,
      autoDeleteObjects: true,
    });

    const securityHeaders = new cloudfront.ResponseHeadersPolicy(this, 'SecurityHeaders', {
      securityHeadersBehavior: {
        contentSecurityPolicy: {
          contentSecurityPolicy: [
            "default-src 'self'",
            "img-src 'self' data:",
            "style-src 'self'",
            "script-src 'self'",
            "font-src 'self'",
            `connect-src 'self' ${new URL(props.paymentApiUrl).origin}`,
            "frame-ancestors 'none'",
            "base-uri 'self'",
            "form-action 'self'",
          ].join('; '),
          override: true,
        },
        strictTransportSecurity: {
          accessControlMaxAge: Duration.days(730),
          includeSubdomains: true,
          override: true,
        },
        contentTypeOptions: { override: true },
        referrerPolicy: {
          referrerPolicy: cloudfront.HeadersReferrerPolicy.STRICT_ORIGIN_WHEN_CROSS_ORIGIN,
          override: true,
        },
        frameOptions: { frameOption: cloudfront.HeadersFrameOption.DENY, override: true },
      },
    });

    const distribution = new cloudfront.Distribution(this, 'Distribution', {
      defaultRootObject: 'index.html',
      defaultBehavior: {
        origin: S3BucketOrigin.withOriginAccessControl(site),
        viewerProtocolPolicy: cloudfront.ViewerProtocolPolicy.REDIRECT_TO_HTTPS,
        responseHeadersPolicy: securityHeaders,
        functionAssociations: [
          {
            eventType: cloudfront.FunctionEventType.VIEWER_REQUEST,
            function: new cloudfront.Function(this, 'SpaFallback', {
              code: cloudfront.FunctionCode.fromInline(SPA_FALLBACK_CODE),
              runtime: cloudfront.FunctionRuntime.JS_2_0,
            }),
          },
        ],
      },
      additionalBehaviors: {
        '/api/*': {
          origin: new HttpOrigin(Fn.select(2, Fn.split('/', httpApi.apiEndpoint)), {
            protocolPolicy: cloudfront.OriginProtocolPolicy.HTTPS_ONLY,
          }),
          viewerProtocolPolicy: cloudfront.ViewerProtocolPolicy.REDIRECT_TO_HTTPS,
          allowedMethods: cloudfront.AllowedMethods.ALLOW_ALL,
          cachePolicy: cloudfront.CachePolicy.CACHING_DISABLED,
          originRequestPolicy: cloudfront.OriginRequestPolicy.ALL_VIEWER_EXCEPT_HOST_HEADER,
        },
      },
    });

    new BucketDeployment(this, 'SiteDeployment', {
      sources: [Source.asset(props.siteDir)],
      destinationBucket: site,
      distribution,
      distributionPaths: ['/*'],
      prune: false,
    });

    new CfnBudget(this, 'MonthlyBudget', {
      budget: {
        budgetType: 'COST',
        timeUnit: 'MONTHLY',
        budgetLimit: { amount: 30, unit: 'USD' },
      },
      notificationsWithSubscribers: [
        {
          notification: {
            notificationType: 'ACTUAL',
            comparisonOperator: 'GREATER_THAN',
            threshold: 80,
            thresholdType: 'PERCENTAGE',
          },
          subscribers: [{ subscriptionType: 'EMAIL', address: props.budgetEmail }],
        },
      ],
    });

    new CfnOutput(this, 'SiteUrl', { value: `https://${distribution.distributionDomainName}` });
    new CfnOutput(this, 'ApiDocsUrl', {
      value: `https://${distribution.distributionDomainName}/api/docs`,
    });
  }
}
