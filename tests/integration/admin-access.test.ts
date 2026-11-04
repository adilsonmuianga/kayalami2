import { beforeEach, describe, expect, it, vi } from 'vitest';

const { getIdentity } = vi.hoisted(() => ({ getIdentity: vi.fn() }));
vi.mock('@/lib/auth', () => ({ getIdentity }));
vi.mock('@/lib/env', () => ({ isSupabaseConfigured: true }));

import { apiIdentity } from '@/server/api';

describe('Administrative access requires staff permissions and MFA', () => {
  beforeEach(() => getIdentity.mockReset());

  it('rejects unauthenticated requests', async () => {
    getIdentity.mockResolvedValue(null);
    await expect(apiIdentity()).rejects.toMatchObject({ status: 401 });
  });

  it('rejects artist accounts even with MFA', async () => {
    getIdentity.mockResolvedValue({ isStaff: false, roles: [], aal: 'aal2' });
    await expect(apiIdentity()).rejects.toMatchObject({ status: 403 });
  });

  it.each([false, true])('requires a second factor for staff reads and writes (write=%s)', async write => {
    getIdentity.mockResolvedValue({ isStaff: true, roles: ['super_admin'], aal: 'aal1' });
    await expect(apiIdentity('admin.read', write)).rejects.toMatchObject({ status: 403 });
  });

  it('allows verified staff only within their permissions', async () => {
    const identity = { isStaff: true, roles: ['editor'], aal: 'aal2' };
    getIdentity.mockResolvedValue(identity);
    await expect(apiIdentity('content.edit', true)).resolves.toBe(identity);
    await expect(apiIdentity('users.manage', true)).rejects.toMatchObject({ status: 403 });
  });
});
