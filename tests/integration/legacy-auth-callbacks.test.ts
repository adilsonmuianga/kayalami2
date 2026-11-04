import { beforeEach, describe, expect, it, vi } from 'vitest';
import { NextRequest } from 'next/server';
const mocks = vi.hoisted(() => ({ exchange: vi.fn(), redirect: vi.fn(), identity: vi.fn() }));
vi.mock('server-only', () => ({}));
vi.mock('@/lib/env', () => ({ isSupabaseConfigured: true }));
vi.mock('@/lib/supabase/server', () => ({ createClient: async () => ({ auth: { exchangeCodeForSession: mocks.exchange } }) }));
vi.mock('@/lib/auth', () => ({ getIdentity: mocks.identity }));
vi.mock('next/navigation', () => ({ useRouter: vi.fn(), redirect: mocks.redirect }));
import { GET } from '@/app/confirmar-email/route';
import PasswordPage from '@/app/(auth)/nova-palavra-passe/page';

beforeEach(() => { vi.clearAllMocks(); mocks.exchange.mockResolvedValue({ error: null }); });
describe('existing Supabase redirect URLs', () => {
  it('accepts email confirmation on the already allowed URL', async () => {
    const response = await GET(new NextRequest('https://kayalami.vercel.app/confirmar-email?code=synthetic-test-code'));
    expect(mocks.exchange).toHaveBeenCalledWith('synthetic-test-code');
    expect(response.headers.get('location')).toBe('https://kayalami.vercel.app/artista');
  });
  it('does not redirect confirmation to an external destination', async () => {
    const response = await GET(new NextRequest('https://kayalami.vercel.app/confirmar-email?code=synthetic-test-code&next=https://external.invalid'));
    expect(response.headers.get('location')).toBe('https://kayalami.vercel.app/artista');
  });
  it('exchanges recovery codes before checking the password form session', async () => {
    mocks.redirect.mockImplementation(() => { throw new Error('REDIRECT'); });
    await expect(PasswordPage({ searchParams: Promise.resolve({ code: 'synthetic-test-code' }) })).rejects.toThrow('REDIRECT');
    expect(mocks.redirect).toHaveBeenCalledWith('/auth/callback?code=synthetic-test-code&next=%2Fnova-palavra-passe');
    expect(mocks.identity).not.toHaveBeenCalled();
  });
});
