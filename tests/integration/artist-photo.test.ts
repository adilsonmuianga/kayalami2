import { beforeEach, describe, expect, it, vi } from 'vitest';
import { NextRequest } from 'next/server';

const mocks = vi.hoisted(() => ({ identity: vi.fn(), client: vi.fn(), signed: vi.fn(), upload: vi.fn(), insert: vi.fn(), asset: vi.fn(), artist: vi.fn() }));
vi.mock('server-only', () => ({}));
vi.mock('@/lib/auth', () => ({ getIdentity: mocks.identity }));
vi.mock('@/lib/supabase/server', () => ({ createClient: mocks.client }));
vi.mock('next/cache', () => ({ revalidatePath: vi.fn() }));

import { GET } from '@/app/api/media/[id]/route';
import { POST as uploadPhoto } from '@/app/api/artist/upload/route';
import { POST as saveProfile } from '@/app/api/artist/profile/route';

const owner = '11111111-1111-4111-8111-111111111111';
const id = '22222222-2222-4222-8222-222222222222';
const image = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=', 'base64');
const context = { params: Promise.resolve({ id }) };
let supabase: Record<string, unknown>;

beforeEach(() => {
  vi.clearAllMocks();
  mocks.signed.mockResolvedValue({ data: { signedUrl: 'https://storage.example.invalid/temporary' }, error: null });
  mocks.upload.mockResolvedValue({ error: null });
  mocks.insert.mockReturnValue({ select: () => ({ single: async () => ({ data: { id }, error: null }) }) });
  mocks.asset.mockResolvedValue({ data: { bucket: 'media-private', path: `${owner}/photo.webp`, is_public: false }, error: null });
  mocks.artist.mockResolvedValue({ data: null, error: null });
  const query = { eq: () => query, maybeSingle: mocks.asset, single: mocks.asset, then: (resolve: (value: unknown) => unknown) => Promise.resolve({ count: 0, error: null }).then(resolve) };
  const artistQuery = { eq: () => artistQuery, maybeSingle: mocks.artist };
  supabase = { from: (table: string) => ({ select: () => table === 'artists' ? artistQuery : query, insert: mocks.insert }), storage: { from: () => ({ createSignedUrl: mocks.signed, upload: mocks.upload, getPublicUrl: () => ({ data: { publicUrl: 'https://storage.example.invalid/public/photo.webp' } }) }) } };
  mocks.client.mockResolvedValue(supabase);
  mocks.identity.mockResolvedValue({ user: { id: owner }, isStaff: false, aal: 'aal1', supabase });
});

describe('stable photo URLs and access', () => {
  it('refreshes a private preview URL with private cache headers', async () => {
    const response = await GET(new Request(`https://kayalami.vercel.app/api/media/${id}`), context);
    expect(response.status).toBe(307);
    expect(response.headers.get('location')).toBe('https://storage.example.invalid/temporary');
    expect(response.headers.get('cache-control')).toContain('no-store');
  });
  it('does not sign private images for an anonymous visitor', async () => {
    mocks.identity.mockResolvedValue(null);
    expect((await GET(new Request('https://kayalami.vercel.app'), context)).status).toBe(403);
    expect(mocks.signed).not.toHaveBeenCalled();
  });
  it('allows staff private previews without requiring MFA', async () => {
    mocks.identity.mockResolvedValue({ isStaff: true, aal: 'aal1' });
    mocks.signed.mockResolvedValue({ data: { signedUrl: 'https://storage.example.invalid/signed' }, error: null });
    const response = await GET(new Request('https://kayalami.vercel.app'), context);
    expect(response.headers.get('location')).toBe('https://storage.example.invalid/signed');
  });
  it('lets visitors read an already public photo without signing it', async () => {
    mocks.asset.mockResolvedValue({ data: { bucket: 'media-public', path: 'photo.webp', is_public: true }, error: null });
    mocks.identity.mockResolvedValue(null);
    const response = await GET(new Request('https://kayalami.vercel.app'), context);
    expect(response.headers.get('location')).toBe('https://storage.example.invalid/public/photo.webp');
    expect(mocks.signed).not.toHaveBeenCalled();
  });
  it('does not turn storage denials into usable image URLs', async () => {
    mocks.signed.mockResolvedValue({ data: null, error: { message: 'Denied' } });
    expect((await GET(new Request('https://kayalami.vercel.app'), context)).status).toBe(404);
  });
});

describe('artist upload and photo ownership', () => {
  const uploadRequest = (makePublic = false) => {
    const body = new FormData(); body.set('file', new File([Uint8Array.from(image)], 'photo.png', { type: 'image/png' }));
    if (makePublic) body.set('is_public', 'true');
    return new NextRequest('https://kayalami.vercel.app/api/artist/upload', { method: 'POST', body });
  };
  it('uploads the image privately and returns a reference with no expiring token', async () => {
    const response = await uploadPhoto(uploadRequest());
    expect(response.status).toBe(201);
    expect((await response.json()).url).toBe(`/api/media/${id}`);
    expect(mocks.insert).toHaveBeenCalledWith(expect.objectContaining({ bucket: 'media-private', is_public: false, owner_id: owner }));
  });
  it('refuses an artist attempt to select the public bucket', async () => {
    expect((await uploadPhoto(uploadRequest(true))).status).toBe(403);
    expect(mocks.upload).not.toHaveBeenCalled();
  });
  it('refuses attaching a photo outside the artist library', async () => {
    mocks.asset.mockResolvedValue({ data: null, error: null });
    const response = await saveProfile(new NextRequest('https://kayalami.vercel.app/api/artist/profile', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name: 'Artista', biography: 'Uma biografia suficientemente longa.', specialty: 'Música', location: 'Maputo', public_consent: true, image_url: `/api/media/${id}`, submit: false }) }));
    expect(response.status).toBe(403);
    expect(mocks.insert).not.toHaveBeenCalled();
  });
});
