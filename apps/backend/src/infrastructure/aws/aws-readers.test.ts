import { GetSecretValueCommand } from '@aws-sdk/client-secrets-manager';
import { GetParametersByPathCommand } from '@aws-sdk/client-ssm';
import { awsReaders } from './aws-readers';

describe('awsReaders', () => {
  it('reads the secret string', async () => {
    const send = jest.fn(() => Promise.resolve({ SecretString: '{"a":1}' }));
    const { readSecret } = awsReaders({ send }, { send: jest.fn() });

    await expect(readSecret('arn:secret')).resolves.toBe('{"a":1}');
    const [command] = send.mock.calls[0] as unknown as [GetSecretValueCommand];
    expect(command).toBeInstanceOf(GetSecretValueCommand);
    expect(command.input).toEqual({ SecretId: 'arn:secret' });
  });

  it('fails on an empty secret', async () => {
    const { readSecret } = awsReaders({ send: () => Promise.resolve({}) }, { send: jest.fn() });
    await expect(readSecret('arn:secret')).rejects.toThrow('has no value');
  });

  it('reads every page of decrypted parameters, keyed by their last segment', async () => {
    const send = jest
      .fn()
      .mockResolvedValueOnce({
        Parameters: [{ Name: '/app/payment/public-key', Value: 'pub' }, { Name: '/app/x' }],
        NextToken: 'next',
      })
      .mockResolvedValueOnce({ Parameters: [{ Name: '/app/payment/private-key', Value: 'prv' }] });
    const { readParameters } = awsReaders({ send: jest.fn() }, { send });

    await expect(readParameters('/app/payment')).resolves.toEqual({
      'public-key': 'pub',
      'private-key': 'prv',
    });
    const commands = send.mock.calls.map(([command]) => command as GetParametersByPathCommand);
    expect(commands[0]).toBeInstanceOf(GetParametersByPathCommand);
    expect(commands.map((command) => command.input)).toEqual([
      { Path: '/app/payment', WithDecryption: true, NextToken: undefined },
      { Path: '/app/payment', WithDecryption: true, NextToken: 'next' },
    ]);
  });

  it('returns no parameters when the path is empty', async () => {
    const { readParameters } = awsReaders({ send: jest.fn() }, { send: () => Promise.resolve({}) });
    await expect(readParameters('/app/payment')).resolves.toEqual({});
  });

  it('builds real clients by default', () => {
    const readers = awsReaders();
    expect(typeof readers.readSecret).toBe('function');
    expect(typeof readers.readParameters).toBe('function');
  });
});
