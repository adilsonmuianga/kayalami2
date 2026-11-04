import { beforeEach, describe, expect, it, vi } from 'vitest';
const mocks = vi.hoisted(() => ({ identity: vi.fn(), insert: vi.fn(), update: vi.fn() }));
vi.mock('server-only', () => ({}));
vi.mock('@/lib/auth', () => ({ getIdentity: mocks.identity }));
vi.mock('@/lib/env', () => ({ isSupabaseConfigured: true }));
vi.mock('next/cache', () => ({ revalidatePath: vi.fn() }));
import { POST, PATCH } from '@/app/api/admin/[resource]/route';

const id = '11111111-1111-4111-8111-111111111111';
const context = { params: Promise.resolve({ resource: 'artist_works' }) };
const request = (method: string, body: unknown) => new Request('https://kayalami.vercel.app/api/admin/artist_works', { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
beforeEach(() => {
  vi.clearAllMocks();
  const query = { eq: () => query, single: async () => ({ data: { media_asset_id: id, external_url: null }, error: null }) };
  mocks.identity.mockResolvedValue({ user: { id }, roles: ['super_admin'], isStaff: true, aal: 'aal2', supabase: { from: () => ({ select: () => query, insert: mocks.insert, update: mocks.update }) } });
});
describe('admin work source writes', () => {
  it('refuses creating a work with both an uploaded asset and a link', async () => {
    const response = await POST(request('POST', { title: 'Obra', media_asset_id: id, external_url: 'https://example.invalid/obra' }), context);
    expect(response.status).toBe(422); expect(mocks.insert).not.toHaveBeenCalled();
  });
  it('checks the stored asset when a partial update adds a link', async () => {
    const response = await PATCH(request('PATCH', { id, external_url: 'https://example.invalid/obra' }), context);
    expect(response.status).toBe(422); expect(mocks.update).not.toHaveBeenCalled();
  });
});
