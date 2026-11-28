import { GetSecretValueCommand, SecretsManagerClient } from '@aws-sdk/client-secrets-manager';
import { GetParametersByPathCommand, SSMClient } from '@aws-sdk/client-ssm';
import type { AwsReaders } from './aws-env';

type Sender<C> = { send(command: C): Promise<unknown> };

export const awsReaders = (
  secrets: Sender<GetSecretValueCommand> = new SecretsManagerClient({}),
  ssm: Sender<GetParametersByPathCommand> = new SSMClient({}),
): AwsReaders => ({
  readSecret: async (id) => {
    const { SecretString } = (await secrets.send(new GetSecretValueCommand({ SecretId: id }))) as {
      SecretString?: string;
    };
    if (!SecretString) throw new Error('The database secret has no value');
    return SecretString;
  },
  readParameters: async (path) => {
    const values: Record<string, string> = {};
    let NextToken: string | undefined;
    do {
      const page = (await ssm.send(
        new GetParametersByPathCommand({ Path: path, WithDecryption: true, NextToken }),
      )) as { Parameters?: { Name?: string; Value?: string }[]; NextToken?: string };
      for (const { Name, Value } of page.Parameters ?? []) {
        if (Name && Value) values[Name.slice(Name.lastIndexOf('/') + 1)] = Value;
      }
      NextToken = page.NextToken;
    } while (NextToken);
    return values;
  },
});
