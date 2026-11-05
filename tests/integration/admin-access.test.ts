import { beforeEach, describe, expect, it, vi } from 'vitest';

const { getIdentity } = vi.hoisted(() => ({ getIdentity: vi.fn() }));
vi.mock('@/lib/auth', () => ({ getIdentity }));
vi.mock('@/lib/env', () => ({ isSupabaseConfigured: true }));

import { apiIdentity } from '@/server/api';

describe('Administrative access requires staff permissions', () => {
  beforeEach(() => getIdentity.mockReset());

  it('rejects unauthenticated requests', async () => {
    getIdentity.mockResolvedValue(null);
    await expect(apiIdentity()).rejects.toMatchObject({ status: 401 });
  });

  it('rejects artist accounts', async () => {
    getIdentity.mockResolvedValue({ isStaff: false, roles: [], aal: 'aal1' });
    await expect(apiIdentity()).rejects.toMatchObject({ status: 403 });
  });

  it.each([false, true])('allows staff reads and writes with email and password without MFA (write=%s)', async write => {
    const identity = { isStaff: true, roles: ['super_admin'], aal: 'aal1' };
    getIdentity.mockResolvedValue(identity);
    await expect(apiIdentity('admin.read', write)).resolves.toBe(identity);
  });

  it('allows verified staff only within their permissions', async () => {
    const identity = { isStaff: true, roles: ['editor'], aal: 'aal1' };
    getIdentity.mockResolvedValue(identity);
    await expect(apiIdentity('content.edit', true)).resolves.toBe(identity);
    await expect(apiIdentity('users.manage', true)).rejects.toMatchObject({ status: 403 });
  });
});
