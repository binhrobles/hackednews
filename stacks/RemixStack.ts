import { Certificate } from 'aws-cdk-lib/aws-certificatemanager';
import { CfnFunction } from 'aws-cdk-lib/aws-lambda';
import { RemixSite, StackContext, use } from 'sst/constructs';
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
  });

  // Hard ceiling on concurrent SSR invocations (and the DynamoDB reads behind
  // them); excess requests are throttled with a 429 and not billed.
  const serverFn = site.cdk?.function?.node.defaultChild as
    | CfnFunction
    | undefined;
  if (serverFn) serverFn.reservedConcurrentExecutions = 2;

  // Add the site's URL to stack output
  stack.addOutputs({
    URL: site.url || 'localhost',
  });
}
