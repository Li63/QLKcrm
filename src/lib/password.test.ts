import { describe, expect, it } from 'vitest';
import { hashPassword, verifyPassword } from './password';

describe('passwords', () => {
  it('accepts the password used to create a hash and rejects another password', async () => {
    const hash = await hashPassword('crm-password-2026');
    await expect(verifyPassword('crm-password-2026', hash)).resolves.toBe(true);
    await expect(verifyPassword('wrong-password', hash)).resolves.toBe(false);
  });
});
