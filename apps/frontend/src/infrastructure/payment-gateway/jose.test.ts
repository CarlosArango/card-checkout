/** @jest-environment node */
import { EncryptJWT, exportSPKI, generateKeyPair, importSPKI, jwtDecrypt } from 'jose';

describe('jose under ts-jest', () => {
  it('round-trips a payload with RSA-OAEP-256 and A256GCM', async () => {
    const { publicKey, privateKey } = await generateKeyPair('RSA-OAEP-256', { extractable: true });
    const key = await importSPKI(await exportSPKI(publicKey), 'RSA-OAEP-256');
    const jwe = await new EncryptJWT({ a: 'b' })
      .setProtectedHeader({ alg: 'RSA-OAEP-256', enc: 'A256GCM' })
      .encrypt(key);
    expect((await jwtDecrypt(jwe, privateKey)).payload).toEqual({ a: 'b' });
  });
});
