import { beforeEach, describe, expect, it, vi } from 'vitest';

const { rpc } = vi.hoisted(() => ({ rpc: vi.fn() }));
vi.mock('@/lib/supabase/server', () => ({ createClient: async () => ({ rpc }) }));
vi.mock('@/lib/env', () => ({ isSupabaseConfigured: true }));
vi.mock('@/lib/auth', () => ({ getIdentity: vi.fn() }));

import { POST } from '@/app/api/contact/route';

const request = () => new Request('https://kayalami.vercel.app/api/contact', {
  method: 'POST',
  headers: { 'content-type': 'application/json', origin: 'https://kayalami.vercel.app', 'x-real-ip': '192.0.2.10' },
  body: JSON.stringify({ name: 'Verificação', email: 'teste@example.invalid', subject: 'Verificação de persistência', message: 'Esta mensagem verifica a confirmação da gravação.', privacy_consent: true, website: '' }),
});

describe('Contact submission confirms database persistence', () => {
  beforeEach(() => {
    rpc.mockReset();
    vi.stubEnv('CONTACT_HASH_SECRET', 'test-only-contact-hash-secret-at-least-32-characters');
    vi.stubEnv('DEMO_MODE', 'false');
  });

  it.each(['false', 'true'])('never claims success when the database denies the write (DEMO_MODE=%s)', async demo => {
    vi.stubEnv('DEMO_MODE', demo);
    rpc.mockResolvedValue({ data: null, error: { code: '42501', message: 'permission denied' } });
    const response = await POST(request());
    expect(response.status).toBe(403);
    expect(await response.json()).not.toHaveProperty('data');
  });

  it('does not confirm success without a persisted identifier', async () => {
    rpc.mockResolvedValue({ data: null, error: null });
    expect((await POST(request())).status).toBe(503);
  });

  it('returns the database identifier and hashes the network address', async () => {
    const id = '11111111-1111-4111-8111-111111111111';
    rpc.mockResolvedValue({ data: id, error: null });
    const response = await POST(request());
    expect(response.status).toBe(201);
    expect((await response.json()).data.id).toBe(id);
    const payload = rpc.mock.calls[0][1];
    expect(payload.p_rate_key).toMatch(/^[a-f0-9]{64}$/);
    expect(JSON.stringify(payload)).not.toContain('192.0.2.10');
  });

  it('reports the database quota as a retryable rate limit', async () => {
    rpc.mockResolvedValue({ data: null, error: { code: 'P0001', message: 'rate limited' } });
    expect((await POST(request())).status).toBe(429);
  });
});
