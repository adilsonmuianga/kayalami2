import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({ upload: vi.fn(), insert: vi.fn(), identity: vi.fn() }));
vi.mock('server-only', () => ({}));
vi.mock('@/lib/auth', () => ({ getIdentity: vi.fn() }));
vi.mock('@/server/api', async original => ({ ...await original<typeof import('@/server/api')>(), apiIdentity: mocks.identity }));

import { POST } from '@/app/api/admin/media/route';

const userId = '11111111-1111-4111-8111-111111111111';
const image = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=', 'base64');
const request = (bytes: Uint8Array, type = 'image/png', filename = 'teste.png') => {
  const body = new FormData();
  body.set('file', new File([Uint8Array.from(bytes)], filename, { type }));
  body.set('alt_text', 'Imagem de verificação');
  return new Request('https://kayalami.vercel.app/api/admin/media', { method: 'POST', headers: { origin: 'https://kayalami.vercel.app' }, body });
};

describe('Administrative image uploads', () => {
  beforeEach(() => {
    mocks.upload.mockReset().mockResolvedValue({ error: null });
    mocks.insert.mockReset().mockReturnValue({ select: () => ({ single: async () => ({ data: { id: 'asset-test' }, error: null }) }) });
    mocks.identity.mockResolvedValue({ user: { id: userId }, supabase: { storage: { from: () => ({ upload: mocks.upload }) }, from: () => ({ insert: mocks.insert }) } });
  });

  it('decodes a real image, uploads WebP and registers the private asset', async () => {
    const response = await POST(request(image));
    expect(response.status).toBe(201);
    const [path, bytes, options] = mocks.upload.mock.calls[0];
    expect(path).toMatch(new RegExp(`^${userId}/.*\\.webp$`));
    expect(Buffer.from(bytes).subarray(8, 12).toString()).toBe('WEBP');
    expect(options.contentType).toBe('image/webp');
    expect(mocks.insert).toHaveBeenCalledWith(expect.objectContaining({ bucket: 'media-private', is_public: false, mime_type: 'image/webp', owner_id: userId }));
  });

  it('rejects unsupported PDF files instead of advertising image processing for them', async () => {
    const response = await POST(request(Buffer.from('%PDF-1.7 fake PDF'), 'application/pdf', 'teste.pdf'));
    expect(response.status).toBe(422);
    expect(mocks.upload).not.toHaveBeenCalled();
  });

  it('rejects files above the limit used by the deployed Vercel endpoint', async () => {
    expect((await POST(request(new Uint8Array(4 * 1024 * 1024 + 1)))).status).toBe(413);
    expect(mocks.upload).not.toHaveBeenCalled();
  });

  it('bounds streamed request bodies even without Content-Length', async () => {
    const body = new ReadableStream({ start(controller) { controller.enqueue(new Uint8Array(3 * 1024 * 1024)); controller.enqueue(new Uint8Array(3 * 1024 * 1024)); controller.close(); } });
    const streamed = new Request('https://kayalami.vercel.app/api/admin/media', { method: 'POST', headers: { origin: 'https://kayalami.vercel.app', 'content-type': 'multipart/form-data; boundary=test' }, body, duplex: 'half' } as RequestInit);
    expect((await POST(streamed)).status).toBe(413);
    expect(mocks.upload).not.toHaveBeenCalled();
  });
});
