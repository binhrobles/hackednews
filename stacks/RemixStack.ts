import { Certificate } from 'aws-cdk-lib/aws-certificatemanager';
import {
  CachePolicy,
  CfnDistribution,
  CfnOriginAccessControl,
  IDistribution,
} from 'aws-cdk-lib/aws-cloudfront';
import { PolicyStatement, ServicePrincipal } from 'aws-cdk-lib/aws-iam';
import { CfnFunction } from 'aws-cdk-lib/aws-lambda';
import { Bucket } from 'aws-cdk-lib/aws-s3';
import { RemixSite, Stack, StackContext, use } from 'sst/constructs';
import { BackendStack } from './BackendStack';

export function RemixStack({ stack }: StackContext) {
  const { table } = use(BackendStack);

  // Create the Remix site
  const site = new RemixSite(stack, 'Site', {
    bind: [table],
    customDomain: {
      domainName: 'hn.binhrobles.com',
      isExternalDomain: true,
      cdk: {
        certificate: Certificate.fromCertificateArn(
          stack,
          'HNCert',
          'arn:aws:acm:us-east-1:152014527758:certificate/9300e347-ad37-4f68-aef8-f8c1024f7abb'
        ),
      },
    },
    // CloudFront Free flat-rate plan disallows custom cache policies; SST's
    // default server policy has a 0s TTL anyway.
    cdk: { serverCachePolicy: CachePolicy.CACHING_DISABLED },
  });

  if (site.cdk) {
    // Hard ceiling on concurrent SSR invocations (and the DynamoDB reads
    // behind them); excess requests are throttled with a 429 and not billed.
    const serverFn = site.cdk.function?.node.defaultChild as CfnFunction;
    serverFn.reservedConcurrentExecutions = 2;

    useOriginAccessControl(stack, site.cdk.distribution, site.cdk.bucket);
  }

  // Add the site's URL to stack output
  stack.addOutputs({
    URL: site.url || 'localhost',
  });
}

// Swap SST's legacy S3 origin access identity (OAI) for origin access control
// (OAC), which the CloudFront Free flat-rate plan requires.
function useOriginAccessControl(
  stack: Stack,
  distribution: IDistribution,
  bucket: Bucket
) {
  const oac = new CfnOriginAccessControl(stack, 'SiteOAC', {
    originAccessControlConfig: {
      name: `${stack.stackName}-site`,
      originAccessControlOriginType: 's3',
      signingBehavior: 'always',
      signingProtocol: 'sigv4',
    },
  });

  const cfnDistribution = distribution.node.defaultChild as CfnDistribution;
  const { origins } = stack.resolve(cfnDistribution.distributionConfig) as {
    origins: { s3OriginConfig?: unknown }[];
  };
  origins.forEach((origin, i) => {
    if (!origin.s3OriginConfig) return;
    cfnDistribution.addPropertyOverride(
      `DistributionConfig.Origins.${i}.S3OriginConfig.OriginAccessIdentity`,
      ''
    );
    cfnDistribution.addPropertyOverride(
      `DistributionConfig.Origins.${i}.OriginAccessControlId`,
      oac.attrId
    );
  });

  bucket.addToResourcePolicy(
    new PolicyStatement({
      actions: ['s3:GetObject'],
      principals: [new ServicePrincipal('cloudfront.amazonaws.com')],
      resources: [bucket.arnForObjects('*')],
      conditions: {
        StringEquals: {
          'AWS:SourceArn': `arn:aws:cloudfront::${stack.account}:distribution/${distribution.distributionId}`,
        },
      },
    })
  );
}
