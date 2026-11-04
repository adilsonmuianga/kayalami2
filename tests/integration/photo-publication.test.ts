import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { createClient } from '@/lib/supabase/server';

const mocks = vi.hoisted(() => ({ single: vi.fn(), update: vi.fn(), uploaded: vi.fn(), downloaded: vi.fn(), saved: vi.fn() }));
vi.mock('server-only', () => ({}));
vi.mock('@/lib/auth', () => ({ getIdentity: vi.fn() }));
import { prepareArtistPhoto } from '@/server/publish-media';

const id = '22222222-2222-4222-8222-222222222222';
const actor = '11111111-1111-4111-8111-111111111111';
const current = { status: 'pending_review', image_url: `/api/media/${id}`, public_consent: true };
const image = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=', 'base64');
const asset = { id, bucket: 'media-private', path: 'owner/photo.png', version: 1, mime_type: 'image/png', is_public: false };
let supabase: Awaited<ReturnType<typeof createClient>>;
beforeEach(() => {
  vi.clearAllMocks();
  mocks.single.mockResolvedValue({ data: asset, error: null });
  mocks.saved.mockResolvedValue({ data: { ...asset, bucket: 'media-public', is_public: true, version: 2 }, error: null });
  mocks.downloaded.mockResolvedValue({ data: new Blob([Uint8Array.from(image)]), error: null });
  mocks.uploaded.mockResolvedValue({ error: null });
  const read = { eq: () => read, single: mocks.single };
  const write = { eq: () => write, select: () => write, single: mocks.saved };
  mocks.update.mockReturnValue(write);
  supabase = { from: () => ({ select: () => read, update: mocks.update }), storage: { from: () => ({ download: mocks.downloaded, upload: mocks.uploaded }) } } as unknown as Awaited<ReturnType<typeof createClient>>;
});

describe('artist approval and private photo publication', () => {
  it('keeps a draft photograph private', async () => {
    await prepareArtistPhoto(supabase, { status: 'draft' }, current, ['super_admin'], actor);
    expect(mocks.uploaded).not.toHaveBeenCalled();
  });
  it('refuses public copying before consent', async () => {
    await expect(prepareArtistPhoto(supabase, { status: 'published', public_consent: false }, current, ['super_admin'], actor)).rejects.toMatchObject({ status: 422 });
    expect(mocks.uploaded).not.toHaveBeenCalled();
  });
  it('preserves separate media permissions for a publisher', async () => {
    await expect(prepareArtistPhoto(supabase, { status: 'published' }, current, ['publisher'], actor)).rejects.toMatchObject({ status: 403 });
    expect(mocks.uploaded).not.toHaveBeenCalled();
  });
  it('lets an administrator approve a consenting profile with its photo', async () => {
    await prepareArtistPhoto(supabase, { status: 'published' }, current, ['super_admin'], actor);
    expect(mocks.uploaded).toHaveBeenCalledWith(expect.stringMatching(new RegExp(`^${actor}/.*\\.webp$`)), expect.any(Buffer), expect.objectContaining({ contentType: 'image/webp', upsert: false }));
    expect(mocks.update).toHaveBeenCalledWith(expect.objectContaining({ bucket: 'media-public', is_public: true, version: 2 }));
  });
  it('does not republish an already public photo', async () => {
    mocks.single.mockResolvedValue({ data: { ...asset, bucket: 'media-public', is_public: true }, error: null });
    await prepareArtistPhoto(supabase, { status: 'published' }, current, ['publisher'], actor);
    expect(mocks.uploaded).not.toHaveBeenCalled();
  });
  it('does not silently approve a failed storage read', async () => {
    mocks.downloaded.mockResolvedValue({ data: null, error: { code: '42501' } });
    await expect(prepareArtistPhoto(supabase, { status: 'published' }, current, ['super_admin'], actor)).rejects.toMatchObject({ status: 403 });
    expect(mocks.uploaded).not.toHaveBeenCalled();
  });
});
